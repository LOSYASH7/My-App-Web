import { useRef, useEffect, useState, useCallback } from 'react';
import Webcam from 'react-webcam';
import { Holistic, POSE_CONNECTIONS } from '@mediapipe/holistic';
import { drawConnectors, drawLandmarks } from '@mediapipe/drawing_utils';

const ALL_COMMANDS = [
  {
    text: "Поднять правую руку вверх", 
    check: (landmarks: any) => 
      landmarks[15]?.y < landmarks[11]?.y && 
      landmarks[13]?.y < landmarks[11]?.y &&
      Math.abs(landmarks[15]?.x - landmarks[11]?.x) < 0.1
  },
  {
    text: "Поднять левую руку вверх", 
    check: (landmarks: any) => 
      landmarks[16]?.y < landmarks[12]?.y && 
      landmarks[14]?.y < landmarks[12]?.y &&
      Math.abs(landmarks[16]?.x - landmarks[12]?.x) < 0.1
  },
  {
    text: "Наклониться влево", 
    check: (landmarks: any) => 
      landmarks[12]?.x < landmarks[11]?.x - 0.1
  },
  {
    text: "Наклониться вправо", 
    check: (landmarks: any) => 
      landmarks[11]?.x < landmarks[12]?.x - 0.1
  },
  {
    text: "Поднять обе руки вверх", 
    check: (landmarks: any) => 
      landmarks[15]?.y < landmarks[11]?.y && 
      landmarks[13]?.y < landmarks[11]?.y &&
      landmarks[16]?.y < landmarks[12]?.y && 
      landmarks[14]?.y < landmarks[12]?.y
  },
  {
    text: "Руки в стороны", 
    check: (landmarks: any) => 
      Math.abs(landmarks[15]?.y - landmarks[11]?.y) < 0.1 &&
      Math.abs(landmarks[16]?.y - landmarks[12]?.y) < 0.1 &&
      landmarks[15]?.x > landmarks[11]?.x + 0.2 &&
      landmarks[16]?.x < landmarks[12]?.x - 0.2
  },
  {
    text: "Присесть", 
    check: (landmarks: any) => 
      landmarks[25]?.y > landmarks[23]?.y + 0.15 &&
      landmarks[26]?.y > landmarks[24]?.y + 0.15
  },
  {
    text: "Встать на цыпочки", 
    check: (landmarks: any) => 
      landmarks[25]?.y < landmarks[23]?.y - 0.1 &&
      landmarks[26]?.y < landmarks[24]?.y - 0.1
  }
];

const PoseGame = () => {
  const webcamRef = useRef<Webcam>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [currentCommand, setCurrentCommand] = useState<string>("");
  const [timeLeft, setTimeLeft] = useState<number>(10);
  const [feedback, setFeedback] = useState<string>("");
  const [isGameActive, setIsGameActive] = useState<boolean>(false);
  const [score, setScore] = useState<number>(0);
  const [isModelReady, setIsModelReady] = useState<boolean>(false);
  const [isWebcamReady, setIsWebcamReady] = useState<boolean>(false);
  const animationRef = useRef<number>();
  const holisticRef = useRef<Holistic>();
  const lastCheckTimeRef = useRef<number>(0);

  // Инициализация Holistic
  const initHolistic = useCallback(() => {
    try {
      const holistic = new Holistic({
        locateFile: (file) => {
          return `https://cdn.jsdelivr.net/npm/@mediapipe/holistic/${file}`;
        }
      });

      holistic.setOptions({
        modelComplexity: 1,
        smoothLandmarks: true,
        minDetectionConfidence: 0.7,
        minTrackingConfidence: 0.7
      });

      holistic.onResults((results) => {
        try {
          onResults(results);
        } catch (error) {
          console.error("Results processing error:", error);
        }
      });

      holisticRef.current = holistic;
      setIsModelReady(true);
      console.log("Holistic initialized");
    } catch (error) {
      console.error("Holistic initialization error:", error);
      setFeedback("Ошибка загрузки модели");
    }
  }, []);

  // Обработка результатов
  const onResults = useCallback((results: any) => {
    try {
      const canvas = canvasRef.current;
      const video = webcamRef.current?.video;
      if (!canvas || !video) {
        console.warn("Canvas or video not available");
        return;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        console.warn("Canvas context not available");
        return;
      }

      // Установка размеров canvas
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;

      // Очистка canvas
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      // Отрисовка скелета
      if (results.poseLandmarks) {
        drawConnectors(ctx, results.poseLandmarks, POSE_CONNECTIONS, {
          color: '#6366f1',
          lineWidth: 4
        });
        drawLandmarks(ctx, results.poseLandmarks, {
          color: '#ec4899',
          lineWidth: 2
        });

        // Проверка позы (не чаще чем раз в 500 мс)
        const now = Date.now();
        if (isGameActive && currentCommand && now - lastCheckTimeRef.current > 500) {
          const command = ALL_COMMANDS.find(cmd => cmd.text === currentCommand);
          if (command && command.check(results.poseLandmarks)) {
            lastCheckTimeRef.current = now;
            setFeedback("✓ Успешно!");
            setIsGameActive(false);
            setScore(prev => prev + 1);
            setTimeout(generateNewCommand, 1500);
          }
        }
      }
    } catch (error) {
      console.error("Error in onResults:", error);
    }
  }, [currentCommand, isGameActive]);

  // Генерация новой команды
  const generateNewCommand = useCallback(() => {
    const availableCommands = ALL_COMMANDS.filter(cmd => cmd.text !== currentCommand);
    const randomIndex = Math.floor(Math.random() * availableCommands.length);
    setCurrentCommand(availableCommands[randomIndex].text);
    setTimeLeft(10);
    setFeedback("");
    setIsGameActive(true);
  }, [currentCommand]);

  // Запуск игры
  const startGame = useCallback(() => {
    if (!isModelReady || !isWebcamReady) {
      setFeedback("Система не готова. Подождите...");
      return;
    }
    setScore(0);
    generateNewCommand();
  }, [generateNewCommand, isModelReady, isWebcamReady]);

  // Таймер
  useEffect(() => {
    if (!isGameActive) return;

    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          setFeedback("⌛ Время вышло!");
          setIsGameActive(false);
          setTimeout(generateNewCommand, 2000);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isGameActive, generateNewCommand]);

  // Обработка камеры
  useEffect(() => {
    if (!isModelReady || !isWebcamReady) return;

    const processFrame = async () => {
      try {
        const video = webcamRef.current?.video;
        if (video && video.readyState === 4 && holisticRef.current) {
          await holisticRef.current.send({ image: video });
        }
      } catch (error) {
        console.error("Frame processing error:", error);
      }
      animationRef.current = requestAnimationFrame(processFrame);
    };

    animationRef.current = requestAnimationFrame(processFrame);

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [isModelReady, isWebcamReady]);

  // Инициализация модели
  useEffect(() => {
    initHolistic();

    return () => {
      if (holisticRef.current) {
        holisticRef.current.close();
      }
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [initHolistic]);

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      overflow: 'auto',
      padding: '20px'
    }}>
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        maxWidth: '1000px',
        width: '100%',
        backgroundColor: 'rgba(255, 255, 255, 0.15)',
        backdropFilter: 'blur(10px)',
        borderRadius: '20px',
        padding: '30px',
        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.2)',
        border: '1px solid rgba(255, 255, 255, 0.1)'
      }}>
        <h1 style={{ 
          color: 'white', 
          marginBottom: '20px',
          fontSize: '2.5rem',
          textShadow: '0 2px 4px rgba(0,0,0,0.2)',
          textAlign: 'center'
        }}>Фитнес-игра</h1>
        
        {(!isModelReady || !isWebcamReady) && (
          <div style={{ 
            color: 'white', 
            padding: '20px',
            textAlign: 'center',
            backgroundColor: 'rgba(0,0,0,0.3)',
            borderRadius: '10px',
            marginBottom: '20px'
          }}>
            {!isModelReady && <p>Загрузка модели распознавания поз...</p>}
            {!isWebcamReady && <p>Запрос доступа к камере...</p>}
          </div>
        )}

        <div style={{
          display: 'flex',
          flexDirection: 'row',
          gap: '20px',
          width: '100%',
          justifyContent: 'center',
          alignItems: 'center',
          '@media (max-width: 768px)': {
            flexDirection: 'column'
          }
        }}>
          {/* Видео поток */}
          <div style={{
            position: 'relative',
            width: '640px',
            height: '480px',
            borderRadius: '16px',
            overflow: 'hidden',
            boxShadow: '0 8px 16px rgba(0,0,0,0.2)',
            border: '2px solid rgba(255,255,255,0.2)',
            flexShrink: 0
          }}>
            <Webcam
              ref={webcamRef}
              style={{
                position: 'absolute',
                width: '100%',
                height: '100%',
                objectFit: 'cover'
              }}
              width={640}
              height={480}
              videoConstraints={{
                facingMode: 'user',
                width: 640,
                height: 480
              }}
              onUserMedia={() => {
                console.log("Webcam access granted");
                setIsWebcamReady(true);
              }}
              onUserMediaError={(error) => {
                console.error("Webcam error:", error);
                setFeedback("Ошибка доступа к камере");
              }}
            />
            <canvas
              ref={canvasRef}
              style={{
                position: 'absolute',
                width: '100%',
                height: '100%',
                pointerEvents: 'none'
              }}
              width={640}
              height={480}
            />
          </div>

          {/* Панель управления */}
          <div style={{
            width: '300px',
            padding: '20px',
            backgroundColor: 'rgba(255, 255, 255, 0.2)',
            borderRadius: '16px',
            boxShadow: '0 8px 16px rgba(0,0,0,0.1)',
            display: 'flex',
            flexDirection: 'column',
            gap: '15px',
            border: '1px solid rgba(255, 255, 255, 0.2)'
          }}>
            <div style={{
              padding: '15px',
              background: 'linear-gradient(135deg, rgba(74, 111, 165, 0.8) 0%, rgba(100, 126, 234, 0.8) 100%)',
              color: 'white',
              borderRadius: '12px',
              textAlign: 'center',
              backdropFilter: 'blur(5px)'
            }}>
              <h3 style={{ margin: '0 0 5px 0', fontSize: '1.2rem' }}>Текущая команда</h3>
              <p style={{ fontSize: '18px', fontWeight: 'bold', margin: 0 }}>
                {currentCommand || "—"}
              </p>
            </div>

            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              backgroundColor: 'rgba(255, 255, 255, 0.1)',
              padding: '10px',
              borderRadius: '10px'
            }}>
              <div style={{ fontWeight: 'bold', color: 'white' }}>Время:</div>
              <div style={{
                padding: '5px 10px',
                backgroundColor: 'rgba(0, 0, 0, 0.3)',
                color: 'white',
                borderRadius: '8px',
                fontWeight: 'bold'
              }}>
                {timeLeft} сек
              </div>
            </div>

            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              backgroundColor: 'rgba(255, 255, 255, 0.1)',
              padding: '10px',
              borderRadius: '10px'
            }}>
              <div style={{ fontWeight: 'bold', color: 'white' }}>Счет:</div>
              <div style={{
                padding: '5px 10px',
                backgroundColor: 'rgba(76, 175, 80, 0.7)',
                color: 'white',
                borderRadius: '8px',
                fontWeight: 'bold'
              }}>
                {score}
              </div>
            </div>

            <div style={{
              padding: '12px',
              backgroundColor: feedback.includes("✓") ? 'rgba(76, 175, 80, 0.7)' : 
                              feedback.includes("⌛") ? 'rgba(255, 152, 0, 0.7)' : 'rgba(255, 255, 255, 0.2)',
              color: 'white',
              borderRadius: '10px',
              textAlign: 'center',
              minHeight: '40px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 'bold',
              backdropFilter: 'blur(5px)'
            }}>
              {feedback || (isModelReady && isWebcamReady ? "Готовы начать?" : "Инициализация...")}
            </div>

            <button
              onClick={startGame}
              disabled={!isModelReady || !isWebcamReady}
              style={{
                padding: '12px',
                background: isModelReady && isWebcamReady 
                  ? 'linear-gradient(135deg, rgba(76, 175, 80, 0.8) 0%, rgba(56, 142, 60, 0.8) 100%)'
                  : 'rgba(150, 150, 150, 0.5)',
                color: 'white',
                border: 'none',
                borderRadius: '10px',
                cursor: isModelReady && isWebcamReady ? 'pointer' : 'not-allowed',
                fontSize: '16px',
                fontWeight: 'bold',
                transition: 'all 0.3s ease',
                ':hover': {
                  transform: isModelReady && isWebcamReady ? 'translateY(-2px)' : 'none',
                  boxShadow: isModelReady && isWebcamReady ? '0 4px 8px rgba(0,0,0,0.2)' : 'none'
                }
              }}
            >
              {currentCommand ? 'Начать заново' : 'Начать игру'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PoseGame;