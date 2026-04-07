import { useState, useRef, useEffect, useCallback } from 'react';

const TOTAL_SHOTS = 4;
const COUNTDOWN_SECONDS = 3;

function Photobooth() {
  const [stream, setStream] = useState(null);
  const [photos, setPhotos] = useState([]);
  const [capturing, setCapturing] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [currentShot, setCurrentShot] = useState(0);
  const [filterType, setFilterType] = useState('bw'); 
  const [finalStripUrl, setFinalStripUrl] = useState(null);
  const [error, setError] = useState(null);

  const videoRef = useRef(null);
  const captureCanvasRef = useRef(null);
  const stripCanvasRef = useRef(null);
  const fileInputRef = useRef(null);

  // 1. Iniciar la cámara
  useEffect(() => {
    async function setupCamera() {
      try {
        const mediaStream = await navigator.mediaDevices.getUserMedia({
          video: { width: 1280, height: 720 },
          audio: false,
        });
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
        }
        setStream(mediaStream);
        setError(null);
      } catch (err) {
        console.error("Error al acceder a la cámara:", err);
        setError("No se pudo acceder a la cámara. Intenta subir las fotos.");
      }
    }

    if (!finalStripUrl) setupCamera();

    return () => {
      if (stream) stream.getTracks().forEach(track => track.stop());
    };
  }, [finalStripUrl]);

  // 2. Capturar frame, aplicar filtro y devolver Base64
  const getProcessedPhotoData = useCallback((source, width, height) => {
    const canvas = captureCanvasRef.current;
    const ctx = canvas.getContext('2d');
    canvas.width = width;
    canvas.height = height;

    if (filterType === 'bw') ctx.filter = 'grayscale(100%)';
    else ctx.filter = 'none';

    // Espejar la imagen para que se sienta natural
    ctx.translate(width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(source, 0, 0, width, height);
    
    ctx.setTransform(1, 0, 0, 1, 0, 0); 
    ctx.filter = 'none';

    return canvas.toDataURL('image/jpeg', 0.9);
  }, [filterType]);

  // 3. Subir fotos manualmente (Opción B)
  const handleUpload = (event) => {
    const files = Array.from(event.target.files);
    if (files.length !== TOTAL_SHOTS) {
      alert(`Por favor selecciona exactamente ${TOTAL_SHOTS} imágenes.`);
      fileInputRef.current.value = null;
      return;
    }

    setError(null);
    setFinalStripUrl(null);
    const processedPhotos = [];

    if (stream) {
        stream.getTracks().forEach(track => track.stop());
        setStream(null);
    }

    let loadedCount = 0;
    files.forEach((file, index) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          processedPhotos[index] = getProcessedPhotoData(img, img.width, img.height);
          loadedCount++;
          if (loadedCount === TOTAL_SHOTS) setPhotos(processedPhotos);
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    });
  };

  // 4. Secuencia de fotos en vivo (Opción A)
  const startCaptureSequence = () => {
    if (!stream || capturing) return;
    setFinalStripUrl(null);
    setPhotos([]);
    setCapturing(true);
    setCurrentShot(0);
    runShotSequence(0);
  };

 
   const runShotSequence = (shotIndex) => {
    if (shotIndex >= TOTAL_SHOTS) {
      setCapturing(false);
      setCurrentShot(TOTAL_SHOTS);
      return;
    }

    setCurrentShot(shotIndex);
    let timeLeft = COUNTDOWN_SECONDS;
    setCountdown(timeLeft);

    const timerInterval = setInterval(() => {
      timeLeft--;
      setCountdown(timeLeft);
      
      if (timeLeft <= 0) {
        clearInterval(timerInterval);
        
        const video = videoRef.current;
        // Solución 1: Prevenir fallo si el video aún no ha cargado su tamaño
        const width = video.videoWidth || 1280;
        const height = video.videoHeight || 720;
        const photoDataUrl = getProcessedPhotoData(video, width, height);
        
        // Solución 2: Guardar la foto de forma pura (sin efectos secundarios dentro)
        setPhotos(prev => [...prev, photoDataUrl]);
        
        // Solución 3: Llamar a la siguiente foto FUERA del actualizador de estado
        setTimeout(() => {
          runShotSequence(shotIndex + 1);
        }, 150); // Un pequeño margen de 150ms para que React respire
      }
    }, 1000);
  };

  // 5. Generar el Collage Final (Tira de fotos)
  useEffect(() => {
    if (photos.length === TOTAL_SHOTS && !finalStripUrl) {
      const generateCollage = async () => {
        const canvas = stripCanvasRef.current;
        const ctx = canvas.getContext('2d');

        const photoWidth = 600; 
        const photoHeight = 450; 
        const photoGap = 15; 
        const outerPadding = 30; 
        const bottomPadding = 100; 

        const stripWidth = photoWidth + (outerPadding * 2);
        const stripHeight = (photoHeight * TOTAL_SHOTS) + (photoGap * (TOTAL_SHOTS - 1)) + (outerPadding * 2) + bottomPadding;

        canvas.width = stripWidth;
        canvas.height = stripHeight;

        // Fondo blanco
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, stripWidth, stripHeight);

        const imgLoadPromises = photos.map(src => new Image());
        const images = await Promise.all(imgLoadPromises.map((img, i) => {
            return new Promise((resolve) => {
                img.onload = () => resolve(img);
                img.src = photos[i];
            });
        }));

        let currentY = outerPadding;
        images.forEach(img => {
          ctx.drawImage(img, outerPadding, currentY, photoWidth, photoHeight);
          currentY += photoHeight + photoGap;
        });

        // Branding: "THE-ARE" abajo
        ctx.fillStyle = '#000000';
        ctx.font = 'bold 45px "Courier New", Courier, monospace';
        ctx.textAlign = 'center';
        ctx.fillText("THE-ARE", stripWidth / 2, stripHeight - (bottomPadding / 2) + 10);

        setFinalStripUrl(canvas.toDataURL('image/jpeg', 0.8));
        setPhotos([]); 
      };

      generateCollage();
    }
  }, [photos]);


  // --- RENDERIZADO UI ---

  // PANTALLA 1: Resultado Final (Tira lista para descargar)
  if (finalStripUrl) {
    return (
      <div className="flex flex-col items-center w-full max-w-3xl mx-auto font-mono text-black py-6">
        <h3 className="text-3xl font-bold mb-6">¡Tu tira está lista!</h3>
        <img 
          src={finalStripUrl} 
          alt="Generated Strip" 
          className="max-w-[300px] w-full border-4 border-black shadow-[10px_10px_0_rgba(0,0,0,1)] mb-8" 
        />
        <div className="flex flex-col sm:flex-row gap-4">
          <a 
            href={finalStripUrl} 
            download="THE-ARE_Photobooth.jpg" 
            className="border-4 border-black bg-[#bbf7d0] px-8 py-3 text-xl font-bold text-center cursor-pointer shadow-[6px_6px_0_rgba(0,0,0,1)] hover:translate-x-1 hover:translate-y-1 hover:shadow-none transition-all"
          >
            Descargar Tira ↓
          </a>
          <button 
            className="border-4 border-black bg-white px-8 py-3 text-xl font-bold cursor-pointer shadow-[6px_6px_0_rgba(0,0,0,1)] hover:translate-x-1 hover:translate-y-1 hover:shadow-none transition-all"
            onClick={() => setFinalStripUrl(null)}
          >
            Hacer Otra
          </button>
        </div>
        <canvas ref={captureCanvasRef} className="hidden" />
        <canvas ref={stripCanvasRef} className="hidden" />
      </div>
    );
  }

  // PANTALLA 2: Cámara en vivo y captura
  return (
    <div className="flex flex-col items-center w-full max-w-4xl mx-auto font-mono text-black bg-white border-4 border-black p-6 shadow-[15px_15px_0_rgba(0,0,0,1)] rounded-lg">
      
      {/* Área de la Cámara */}
      <div className="relative w-full aspect-video border-4 border-black bg-black overflow-hidden mb-6 rounded-md">
        <video 
          ref={videoRef} 
          autoPlay 
          playsInline 
          muted 
          className={`w-full h-full object-cover -scale-x-100 ${filterType === 'bw' ? 'grayscale' : ''}`} 
        />
        
        {/* Overlays (Errores o Cuenta atrás) */}
        {error && (
          <div className="absolute inset-0 bg-red-500/80 flex items-center justify-center text-white p-6 text-center text-xl font-bold z-10">
            {error}
          </div>
        )}
        {capturing && (
          <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center text-white z-10">
            <span className="text-9xl font-bold drop-shadow-lg">{countdown}</span>
            <span className="text-2xl mt-4">Foto {currentShot + 1} / {TOTAL_SHOTS}</span>
          </div>
        )}
      </div>

      {/* Footer: Instrucciones y Toggle */}
      <div className="flex flex-col md:flex-row justify-between items-center w-full mb-8 gap-6">
        
        {/* Caja de instrucciones */}
        <div className="border-4 border-black p-4 w-full md:w-3/5 rounded-xl font-bold bg-neutral-50 shadow-[4px_4px_0_rgba(0,0,0,1)]">
          <div className="mb-1">1. Elige tu filtro (b&w o color)</div>
          <div className="mb-1">2. Pulsa START</div>
          <div>3. ¡Haz 4 poses diferentes!</div>
        </div>
        
        {/* Toggle Doodle Personalizado */}
        <div 
          className="flex items-center gap-3 cursor-pointer font-bold select-none group"
          onClick={() => setFilterType(prev => prev === 'bw' ? 'color' : 'bw')}
        >
          <span>b&w</span>
          <div className={`w-16 h-8 border-4 border-black rounded-full relative transition-colors ${filterType === 'bw' ? 'bg-neutral-200' : 'bg-white'}`}>
            <div className={`w-5 h-5 border-4 border-black rounded-full bg-white absolute top-0.5 transition-transform duration-300 ${filterType === 'color' ? 'translate-x-8' : 'translate-x-1'}`}></div>
          </div>
          <span>color</span>
        </div>
      </div>

      {/* Botón de Acción Principal */}
      <div className="flex flex-col items-center w-full">
        <button 
          className="border-4 border-black bg-[#bbf7d0] px-16 py-4 text-3xl font-bold tracking-wider uppercase cursor-pointer shadow-[8px_8px_0_rgba(0,0,0,1)] hover:translate-x-1 hover:translate-y-1 hover:shadow-none hover:bg-[#86efac] disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          onClick={startCaptureSequence} 
          disabled={capturing || !stream}
        >
          {capturing ? 'capturando...' : 'START'}
        </button>
        
        {/* Alternativa: Subir fotos */}
        <div className="mt-4 text-center font-bold text-neutral-600">
            <p>o</p>
            <button 
              className="underline hover:text-black cursor-pointer bg-transparent border-none p-0 font-inherit"
              onClick={() => fileInputRef.current.click()}
            >
              Sube 4 fotos de tu galería
            </button>
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleUpload} 
              multiple 
              accept="image/*" 
              className="hidden" 
            />
        </div>
      </div>

      <canvas ref={captureCanvasRef} className="hidden" />
      <canvas ref={stripCanvasRef} className="hidden" />
    </div>
  );
}

export default Photobooth;