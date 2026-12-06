import type { PoseId } from './poses';

export type Lang = 'ru' | 'en';

const ru = {
  title: 'Следуй за лидером',
  subtitle: 'Фитнес-игра с веб-камерой. Повторяйте позы, пока не кончилось время.',
  poses: {
    rightHandUp: 'Поднимите правую руку',
    leftHandUp: 'Поднимите левую руку',
    bothHandsUp: 'Обе руки вверх',
    tPose: 'Руки в стороны',
    leanLeft: 'Наклонитесь влево',
    leanRight: 'Наклонитесь вправо',
    handsOnHead: 'Руки на голову',
    handsOnHips: 'Руки на пояс',
    squat: 'Присядьте',
    kneeUp: 'Поднимите колено',
  } satisfies Record<PoseId, string>,
  loadingModel: 'Загружаем модель распознавания поз…',
  modelError: 'Не удалось загрузить модель. Проверьте интернет и обновите страницу.',
  enableCamera: 'Включить камеру',
  cameraHint: 'Видео обрабатывается прямо в браузере и никуда не отправляется.',
  cameraDenied: 'Нет доступа к камере. Разрешите его в настройках браузера.',
  cameraMissing: 'Камера не найдена.',
  cameraInsecure: 'Камера работает только по HTTPS или на localhost.',
  cameraError: 'Не удалось включить камеру.',
  start: 'Начать игру',
  restart: 'Сыграть ещё',
  stop: 'Остановить',
  getReady: 'Приготовьтесь',
  command: 'Команда',
  round: 'Раунд',
  score: 'Очки',
  best: 'Рекорд',
  seconds: 'сек',
  hold: 'Держите позу…',
  success: 'Отлично!',
  timeout: 'Время вышло',
  notVisible: 'Отойдите от камеры, чтобы было видно',
  notVisibleBody: 'всё тело',
  notVisibleUpper: 'руки и плечи',
  finished: 'Игра окончена',
  result: (score: number, total: number) => `Вы повторили ${score} из ${total} поз`,
  newBest: 'Новый рекорд!',
  howTo: 'Как играть',
  howToSteps: [
    'Встаньте в 1,5–2 метрах от камеры.',
    'Повторите позу из задания и задержитесь на полсекунды.',
    `10 раундов по 10 секунд. Чем больше поз, тем больше очков.`,
  ],
  noPerson: 'Не видим вас в кадре',
};

const en: typeof ru = {
  title: 'Follow the Leader',
  subtitle: 'A webcam fitness game. Copy the pose before the time runs out.',
  poses: {
    rightHandUp: 'Raise your right hand',
    leftHandUp: 'Raise your left hand',
    bothHandsUp: 'Both hands up',
    tPose: 'Arms out to the sides',
    leanLeft: 'Lean to the left',
    leanRight: 'Lean to the right',
    handsOnHead: 'Hands on your head',
    handsOnHips: 'Hands on your hips',
    squat: 'Squat',
    kneeUp: 'Raise a knee',
  },
  loadingModel: 'Loading the pose detection model…',
  modelError: 'Could not load the model. Check your connection and reload the page.',
  enableCamera: 'Turn on camera',
  cameraHint: 'Video is processed in your browser and never leaves your device.',
  cameraDenied: 'Camera access was blocked. Allow it in your browser settings.',
  cameraMissing: 'No camera found.',
  cameraInsecure: 'The camera only works over HTTPS or on localhost.',
  cameraError: 'Could not start the camera.',
  start: 'Start game',
  restart: 'Play again',
  stop: 'Stop',
  getReady: 'Get ready',
  command: 'Your move',
  round: 'Round',
  score: 'Score',
  best: 'Best',
  seconds: 's',
  hold: 'Hold it…',
  success: 'Nice!',
  timeout: "Time's up",
  notVisible: 'Step back so the camera can see',
  notVisibleBody: 'your whole body',
  notVisibleUpper: 'your arms and shoulders',
  finished: 'Game over',
  result: (score: number, total: number) => `You matched ${score} of ${total} poses`,
  newBest: 'New best!',
  howTo: 'How to play',
  howToSteps: [
    'Stand 1.5 to 2 metres away from the camera.',
    'Copy the pose on screen and hold it for half a second.',
    '10 rounds, 10 seconds each. Every matched pose scores a point.',
  ],
  noPerson: "We can't see you",
};

export const STRINGS = { ru, en };
export type Strings = typeof ru;

export function detectLang(): Lang {
  const saved = localStorage.getItem('lang');
  if (saved === 'ru' || saved === 'en') return saved;
  return navigator.language.toLowerCase().startsWith('ru') ? 'ru' : 'en';
}
