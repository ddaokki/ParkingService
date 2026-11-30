// backend/config/jwtSecret.js
// 예전 기본값은 더 이상 허용하지 않는다.
const OLD_DEFAULT = 'change_me_in_production';

const secret = process.env.JWT_SECRET?.trim();

if (!secret || secret === OLD_DEFAULT) {
  throw new Error(
    'JWT_SECRET 환경변수가 없거나 예전 기본값입니다. 무작위 값을 설정하세요. (backend/.env.example 참고)'
  );
}

export const JWT_SECRET = process.env.JWT_SECRET;
