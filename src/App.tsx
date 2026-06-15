import React, { useState, useCallback, useRef } from 'react';
import { useDropzone } from 'react-dropzone';
import { jsPDF } from 'jspdf';
import {
  FilePlus,
  FileDown,
  Trash2,
  Image as ImageIcon,
  Loader2,
  ArrowUp,
  ArrowDown,
  X,
  Pencil,
  Check,
  FileText,
  Shield,
  Zap,
  GripVertical,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface ImageFile {
  id: string;
  file: File;
  preview: string;
}

const App: React.FC = () => {
  const [images, setImages] = useState<ImageFile[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isDone, setIsDone] = useState(false);
  const [progress, setProgress] = useState(0);
  const [pdfName, setPdfName] = useState('ملفي');
  const [showNameModal, setShowNameModal] = useState(false);
  const [tempName, setTempName] = useState('');
  const nameInputRef = useRef<HTMLInputElement>(null);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const newImages = acceptedFiles.map((file) => ({
      id: Math.random().toString(36).substr(2, 9),
      file,
      preview: URL.createObjectURL(file),
    }));
    setImages((prev) => [...prev, ...newImages]);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.jpeg', '.jpg', '.png', '.webp', '.bmp', '.gif'],
    },
  });

  const removeImage = (id: string) => {
    setImages((prev) => {
      const removed = prev.find((img) => img.id === id);
      if (removed) URL.revokeObjectURL(removed.preview);
      return prev.filter((img) => img.id !== id);
    });
  };

  const clearAll = () => {
    images.forEach((img) => URL.revokeObjectURL(img.preview));
    setImages([]);
  };

  const moveImage = (index: number, direction: 'up' | 'down') => {
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === images.length - 1) return;
    const newImages = [...images];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    [newImages[index], newImages[targetIndex]] = [newImages[targetIndex], newImages[index]];
    setImages(newImages);
  };

  // Open modal to confirm/edit file name before generating
  const handleConvertClick = () => {
    setTempName(pdfName);
    setShowNameModal(true);
    setTimeout(() => nameInputRef.current?.focus(), 150);
  };

  const confirmAndGenerate = () => {
    const finalName = tempName.trim() || 'ملفي';
    setPdfName(finalName);
    setShowNameModal(false);
    generatePDF(finalName);
  };

  const generatePDF = async (fileName: string) => {
    if (images.length === 0) return;
    setIsGenerating(true);
    setProgress(0);

    try {
      const pdf = new jsPDF();

      for (let i = 0; i < images.length; i++) {
        setProgress(Math.round(((i + 1) / images.length) * 100));
        const img = images[i];
        const imgData = await getImageData(img.preview);

        const pageWidth = pdf.internal.pageSize.getWidth();
        const pageHeight = pdf.internal.pageSize.getHeight();

        const imgProps = pdf.getImageProperties(imgData);
        const ratio = imgProps.width / imgProps.height;
        let imgWidth = pageWidth;
        let imgHeight = pageWidth / ratio;

        if (imgHeight > pageHeight) {
          imgHeight = pageHeight;
          imgWidth = pageHeight * ratio;
        }

        const x = (pageWidth - imgWidth) / 2;
        const y = (pageHeight - imgHeight) / 2;

        if (i > 0) pdf.addPage();
        pdf.addImage(imgData, 'JPEG', x, y, imgWidth, imgHeight);
      }

      const safeName = fileName.toLowerCase().endsWith('.pdf') ? fileName : `${fileName}.pdf`;
      pdf.save(safeName);
      setIsDone(true);
      setTimeout(() => setIsDone(false), 3000);
    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('حدث خطأ أثناء إنشاء ملف PDF');
    } finally {
      setIsGenerating(false);
      setProgress(0);
    }
  };

  const getImageData = (url: string): Promise<string> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0);
        }
        resolve(canvas.toDataURL('image/jpeg', 0.9));
      };
      img.onerror = reject;
      img.src = url;
    });
  };

  const totalSize = images.reduce((acc, img) => acc + img.file.size, 0);
  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-slate-100 text-slate-900" dir="rtl">
      {/* ─── Header ─── */}
      <header className="bg-gradient-to-l from-indigo-600 to-blue-600 text-white shadow-xl sticky top-0 z-30">
        <div className="max-w-5xl mx-auto flex justify-between items-center px-4 py-4 md:py-5">
          <div className="flex items-center gap-3">
            <div className="bg-white/20 backdrop-blur-sm p-2.5 rounded-2xl">
              <FileText className="w-7 h-7" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">ملفي</h1>
              <p className="text-blue-200 text-xs md:text-sm">حوّل صورك إلى PDF بسهولة</p>
            </div>
          </div>
          {images.length > 0 && (
            <div className="hidden md:flex items-center gap-3 bg-white/10 backdrop-blur-sm px-4 py-2 rounded-2xl">
              <span className="text-sm">{images.length} صورة</span>
              <span className="text-white/40">|</span>
              <span className="text-sm">{formatSize(totalSize)}</span>
            </div>
          )}
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-6 md:py-10">
        {/* ─── Features ─── */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
          {[
            { icon: <Zap className="w-5 h-5" />, text: 'تحويل فوري', color: 'text-amber-500' },
            { icon: <Shield className="w-5 h-5" />, text: 'خصوصية تامة', color: 'text-green-500' },
            { icon: <ImageIcon className="w-5 h-5" />, text: 'جودة عالية', color: 'text-blue-500' },
            { icon: <GripVertical className="w-5 h-5" />, text: 'ترتيب يدوي', color: 'text-purple-500' },
          ].map((f, i) => (
            <div
              key={i}
              className="bg-white p-3 rounded-2xl flex items-center gap-2.5 shadow-sm border border-slate-100 hover:shadow-md transition-shadow"
            >
              <div className={f.color}>{f.icon}</div>
              <span className="text-xs font-bold text-slate-700">{f.text}</span>
            </div>
          ))}
        </div>

        {/* ─── Upload Area ─── */}
        <div
          {...getRootProps()}
          className={`
            relative border-3 border-dashed rounded-3xl p-8 md:p-12 text-center transition-all cursor-pointer overflow-hidden
            ${isDragActive
              ? 'border-blue-500 bg-blue-50 scale-[1.01]'
              : 'border-slate-300 hover:border-blue-400 bg-white hover:bg-blue-50/30'}
          `}
        >
          <input {...getInputProps()} />
          <div className="flex flex-col items-center gap-4 relative z-10">
            <motion.div
              animate={{ y: [0, -6, 0] }}
              transition={{ repeat: Infinity, duration: 2.5, ease: 'easeInOut' }}
              className="bg-gradient-to-br from-blue-100 to-indigo-100 p-5 rounded-full text-blue-600"
            >
              <FilePlus className="w-10 h-10 md:w-12 md:h-12" />
            </motion.div>
            <div>
              <p className="text-lg md:text-xl font-bold text-slate-800">اسحب وأفلت الصور هنا</p>
              <p className="text-slate-500 mt-1 text-sm">أو اضغط لاختيار الصور من جهازك</p>
            </div>
            <div className="flex gap-2 text-xs text-slate-400 bg-slate-50 px-4 py-1.5 rounded-full">
              <span>JPG</span>
              <span>•</span>
              <span>PNG</span>
              <span>•</span>
              <span>WEBP</span>
              <span>•</span>
              <span>GIF</span>
            </div>
          </div>
        </div>

        {/* ─── File Name & Convert Button ─── */}
        {images.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-8 bg-white p-5 md:p-6 rounded-2xl shadow-sm border border-slate-100"
          >
            {/* File name display */}
            <div className="flex flex-col md:flex-row gap-4 items-stretch md:items-end">
              <div className="flex-1">
                <label className="block text-sm font-bold text-slate-600 mb-2">
                  <Pencil className="w-3.5 h-3.5 inline ml-1" />
                  اسم الملف
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={pdfName}
                    onChange={(e) => setPdfName(e.target.value)}
                    className="flex-1 p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all text-slate-800 font-medium"
                    placeholder="ادخل اسم الملف..."
                  />
                  <span className="text-sm text-slate-400 font-mono">.pdf</span>
                </div>
              </div>

              <button
                onClick={handleConvertClick}
                disabled={isGenerating || images.length === 0}
                className={`
                  w-full md:w-auto px-8 py-3.5 rounded-xl font-bold flex items-center justify-center gap-2 transition-all text-base
                  ${isGenerating
                    ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                    : isDone
                      ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-200'
                      : 'bg-gradient-to-l from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-lg shadow-blue-200 hover:shadow-xl hover:shadow-blue-200'}
                `}
              >
                {isGenerating ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : isDone ? (
                  <Check className="w-5 h-5" />
                ) : (
                  <FileDown className="w-5 h-5" />
                )}
                {isGenerating
                  ? `جاري التحويل... ${progress}%`
                  : isDone
                    ? 'تم التحميل بنجاح ✓'
                    : 'تحويل إلى PDF'}
              </button>
            </div>

            {/* Progress bar */}
            {isGenerating && (
              <div className="mt-4 w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                <motion.div
                  className="h-full bg-gradient-to-l from-blue-500 to-indigo-500 rounded-full"
                  initial={{ width: '0%' }}
                  animate={{ width: `${progress}%` }}
                  transition={{ duration: 0.3 }}
                />
              </div>
            )}
          </motion.div>
        )}

        {/* ─── Images List ─── */}
        <div className="mt-8">
          {images.length > 0 ? (
            <div>
              <div className="flex justify-between items-center mb-4 px-1">
                <h2 className="text-lg font-extrabold text-slate-700">
                  الصور المضافة
                  <span className="mr-2 text-sm font-medium text-slate-400">({images.length} صورة)</span>
                </h2>
                <button
                  onClick={clearAll}
                  className="text-red-500 hover:text-red-700 text-sm font-bold flex items-center gap-1 hover:bg-red-50 px-3 py-1.5 rounded-lg transition-all"
                >
                  <Trash2 className="w-4 h-4" />
                  حذف الكل
                </button>
              </div>

              <div className="space-y-3">
                <AnimatePresence>
                  {images.map((image, index) => (
                    <motion.div
                      layout
                      key={image.id}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: 50, transition: { duration: 0.2 } }}
                      className="flex items-center gap-3 md:gap-4 bg-white p-3 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow group"
                    >
                      {/* Page number */}
                      <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-sm font-bold text-slate-400 flex-shrink-0">
                        {index + 1}
                      </div>

                      {/* Thumbnail */}
                      <div className="w-16 h-16 md:w-20 md:h-20 rounded-xl overflow-hidden bg-slate-100 flex-shrink-0 border border-slate-100">
                        <img src={image.preview} alt="preview" className="w-full h-full object-cover" />
                      </div>

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-slate-800 truncate text-sm">{image.file.name}</p>
                        <div className="flex gap-2 items-center mt-1">
                          <span className="text-[10px] bg-slate-100 px-2 py-0.5 rounded-md text-slate-500 font-medium">
                            {formatSize(image.file.size)}
                          </span>
                          <span className="text-[10px] bg-blue-50 px-2 py-0.5 rounded-md text-blue-600 font-bold uppercase">
                            {image.file.name.split('.').pop()}
                          </span>
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-1">
                        <div className="flex flex-col gap-0.5">
                          <button
                            onClick={() => moveImage(index, 'up')}
                            disabled={index === 0}
                            className="p-1.5 hover:bg-blue-50 rounded-lg text-slate-400 hover:text-blue-600 disabled:opacity-20 transition-all"
                          >
                            <ArrowUp className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => moveImage(index, 'down')}
                            disabled={index === images.length - 1}
                            className="p-1.5 hover:bg-blue-50 rounded-lg text-slate-400 hover:text-blue-600 disabled:opacity-20 transition-all"
                          >
                            <ArrowDown className="w-4 h-4" />
                          </button>
                        </div>

                        <button
                          onClick={() => removeImage(image.id)}
                          className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"
                        >
                          <X className="w-5 h-5" />
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>

              {/* Add more button */}
              <div
                {...getRootProps()}
                className="mt-4 border-2 border-dashed border-slate-200 hover:border-blue-400 rounded-2xl p-4 text-center cursor-pointer transition-all hover:bg-blue-50/50"
              >
                <input {...getInputProps()} />
                <p className="text-sm text-slate-400 font-medium">
                  <FilePlus className="w-4 h-4 inline ml-1" />
                  إضافة المزيد من الصور
                </p>
              </div>
            </div>
          ) : (
            <div className="text-center py-16 text-slate-300">
              <ImageIcon className="w-20 h-20 mx-auto mb-4 opacity-30" />
              <p className="text-slate-400 font-medium">لم يتم اختيار أي صور بعد</p>
              <p className="text-slate-300 text-sm mt-1">ابدأ بسحب الصور أو الضغط على منطقة الرفع</p>
            </div>
          )}
        </div>
      </main>

      {/* ─── How it works ─── */}
      <section className="max-w-5xl mx-auto px-4 mt-16 mb-8">
        <div className="bg-gradient-to-br from-blue-50 to-indigo-50 p-6 md:p-10 rounded-3xl border border-blue-100">
          <h3 className="text-xl font-extrabold text-blue-900 mb-8 text-center">كيفية الاستخدام؟</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { step: '1', title: 'اختر الصور', desc: 'قم بسحب وإسقاط الصور أو اختيارها من جهازك.' },
              { step: '2', title: 'رتب وسمِّ', desc: 'رتب الصور كما تريد واختر اسم الملف المناسب.' },
              { step: '3', title: 'حمّل PDF', desc: 'اضغط على زر التحويل واحصل على ملفك فوراً.' },
            ].map((s, i) => (
              <div key={i} className="text-center">
                <div className="w-12 h-12 bg-gradient-to-br from-blue-600 to-indigo-600 text-white rounded-2xl flex items-center justify-center mx-auto mb-4 font-bold text-lg shadow-lg shadow-blue-200">
                  {s.step}
                </div>
                <h4 className="font-bold text-slate-800 mb-2">{s.title}</h4>
                <p className="text-sm text-slate-600 leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Footer ─── */}
      <footer className="border-t border-slate-200 py-8 text-center text-slate-400 bg-white">
        <div className="max-w-5xl mx-auto px-4">
          <div className="flex flex-col md:flex-row justify-center gap-4 mb-4 text-xs">
            <span className="flex items-center justify-center gap-1">
              <Shield className="w-3.5 h-3.5" />
              خصوصية تامة — المعالجة تتم في متصفحك فقط
            </span>
            <span className="hidden md:inline text-slate-200">|</span>
            <span>مجاني بالكامل بدون تسجيل</span>
          </div>
          <p className="text-sm font-bold text-slate-500">
            ملفي © {new Date().getFullYear()}
          </p>
        </div>
      </footer>

      {/* ─── Name Modal ─── */}
      <AnimatePresence>
        {showNameModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm px-4"
            onClick={() => setShowNameModal(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 30 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 30 }}
              transition={{ type: 'spring', duration: 0.4 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden"
            >
              {/* Modal Header */}
              <div className="bg-gradient-to-l from-blue-600 to-indigo-600 p-5 text-white">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="bg-white/20 p-2 rounded-xl">
                      <FileDown className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="font-bold text-lg">تأكيد اسم الملف</h3>
                      <p className="text-blue-200 text-xs">اختر اسماً مناسباً لملفك</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setShowNameModal(false)}
                    className="p-1.5 hover:bg-white/20 rounded-lg transition-all"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Modal Body */}
              <div className="p-6">
                <label className="block text-sm font-bold text-slate-600 mb-2">اسم الملف</label>
                <div className="flex items-center gap-2 bg-slate-50 border-2 border-slate-200 rounded-xl px-4 py-3 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100 transition-all">
                  <FileText className="w-5 h-5 text-slate-400 flex-shrink-0" />
                  <input
                    ref={nameInputRef}
                    type="text"
                    value={tempName}
                    onChange={(e) => setTempName(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && confirmAndGenerate()}
                    className="flex-1 bg-transparent outline-none font-medium text-slate-800 placeholder-slate-300"
                    placeholder="أدخل اسم الملف..."
                  />
                  <span className="text-sm text-slate-400 font-mono flex-shrink-0">.pdf</span>
                </div>

                {/* Info */}
                <div className="mt-4 bg-blue-50 rounded-xl p-3 flex items-start gap-2">
                  <ImageIcon className="w-4 h-4 text-blue-500 mt-0.5 flex-shrink-0" />
                  <p className="text-xs text-blue-700 leading-relaxed">
                    سيتم تحويل <strong>{images.length} صورة</strong> إلى ملف PDF واحد بحجم تقريبي{' '}
                    <strong>{formatSize(totalSize)}</strong>
                  </p>
                </div>

                {/* Actions */}
                <div className="flex gap-3 mt-6">
                  <button
                    onClick={confirmAndGenerate}
                    className="flex-1 py-3.5 rounded-xl font-bold bg-gradient-to-l from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-200 hover:shadow-xl hover:shadow-blue-200 transition-all flex items-center justify-center gap-2"
                  >
                    <FileDown className="w-5 h-5" />
                    تحويل وتحميل
                  </button>
                  <button
                    onClick={() => setShowNameModal(false)}
                    className="px-6 py-3.5 rounded-xl font-bold bg-slate-100 text-slate-600 hover:bg-slate-200 transition-all"
                  >
                    إلغاء
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default App;
