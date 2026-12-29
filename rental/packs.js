// 대여점 진열장. 적힌 차례대로 놓입니다. 손으로 고치지 않아도 됩니다: 오락실 목록에 게임을 넣거나 빼면 여섯 시간 안에 여기도 저절로 바뀌고, 크기(MB)와 게임이 마지막으로 바뀐 시각(at, 한국 시각)도 같이 고쳐집니다. (.github/workflows/rental.yml → tools/rental/build.mjs)
// 게임 이름은 ../messages.js 의 game.<id>, 팩 그림은 packs/<id>.webp, 받을 파일은 릴리스의 <id>.html 입니다. 무엇을 고쳤는지는 updates.js 에 적습니다.
window.RENTAL_PACKS = [
  { id: 'belittle', mb: 1.3, at: '2026-12-27 22:37' },
  { id: 'block-puzzle', mb: 6.5, at: '2026-12-28 20:08' },
  { id: 'lean-on-me', mb: 1.3, at: '2026-12-28 01:06' },
  { id: 'pull-together', mb: 1.2, at: '2026-12-27 22:37' },
  { id: 'plucking-negative-energy', mb: 2.1, at: '2026-12-29 06:20' },
  { id: 'not-on-my-bridge', mb: 3.2, at: '2026-12-29 06:20' },
  { id: 'kcwf', mb: 2.5, at: '2026-12-28 20:13' },
  { id: 'deep-down', mb: 1.5, at: '2026-12-27 22:37' },
  { id: 'ironfist', mb: 5.4, at: '2026-12-28 20:00' },
  { id: 'egotrip', mb: 4.8, at: '2026-12-29 06:20' },
  { id: 'sajudosa', mb: 10.0, at: '2026-12-29 06:20' },
  { id: 'self-pity-defense', mb: 2.0, at: '2026-12-29 06:20' },
  { id: 'spider', mb: 0.8, at: '2026-12-27 22:37' },
  { id: 'friendhazard', mb: 9.7, at: '2026-12-29 00:28' },
  { id: 'room-of-thought', mb: 1.8, at: '2026-12-27 22:37' },
  { id: 'self-esteem-meter', mb: 2.7, at: '2026-12-29 06:20' },
  { id: 'meaning-of-life', mb: 1.4, at: '2026-12-29 08:16' },
  { id: 'crying-bowl', mb: 0.5, at: '2026-12-27 22:37' },
  { id: 'self-cultivation', mb: 3.9, at: '2026-12-29 07:01' },
  { id: 'kings-orbit', mb: 2.3, at: '2026-12-29 06:20' },
  { id: 'roach', mb: 10.0, at: '2026-12-29 06:20' },
  { id: 'jockey-rider', mb: 3.0, at: '2026-12-28 23:28' },
  { id: 'pigeon', mb: 1.1, at: '2026-12-27 22:37' },
  { id: 'selflove', mb: 2.8, at: '2026-12-28 01:06' },
  { id: 'split', mb: 1.4, at: '2026-12-28 23:28' },
  { id: 'whale', mb: 0.4, at: '2026-12-27 22:37' },
  { id: 'jine', mb: 5.3, at: '2026-12-27 22:37' },
  { id: 'forklift', mb: 1.9, at: '2026-12-29 06:20' },
  { id: 'floor3', mb: 4.2, at: '2026-12-28 23:28' }
];

// 게임이 전부 들어 있는 대여점 파일(릴리스의 rental-shop.html)의 크기. 이것도 저절로 고쳐집니다.
window.RENTAL_SHOP_MB = 56;
