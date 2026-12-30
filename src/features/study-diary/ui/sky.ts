/** 단계를 끝낼수록 하늘이 밝아진다: 새벽, 해돋이, 아침 */
export const SKIES = ["linear-gradient(#1B1238, #4B2262 48%, #C44E4A 78%, #FF9A4D)", "linear-gradient(#2C2668, #8A3F7E 48%, #E86A4C 78%, #FFB35C)", "linear-gradient(#1D4C97, #3F78BD 52%, #E59A6A 82%, #FFD08A)"];
export const GROUND = "#241030";

export const STARS = Array.from({ length: 26 }, (_, index) => ({ left: (index * 61.8 + 7) % 100, top: ((index * index * 7.3 + index * 3) % 56) + 2, size: index % 4 === 0 ? 3 : 2, delay: (index % 7) * 0.45 }));
