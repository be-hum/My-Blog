export const SITE_URL = 'https://computudy-note.is-a.dev';
// The former address, which next.config.js redirects to SITE_URL.
export const LEGACY_SITE_URL = 'https://computudy-note.vercel.app';
export const SITE_NAME = 'COMPUTUDY NOTE';
export const SITE_DESCRIPTION = '보안과 AI를 공부하며 쓰는 학습 노트입니다. 리버싱과 디지털 포렌식 실습, 보안 리포트 리뷰, 그리고 LLM 에이전트를 직접 만들고 평가하는 과정을 정리합니다.';
export const SITE_LOCALE = 'ko_KR';

export const OG_IMAGE = {
  url: '/og.png',
  width: 1200,
  height: 630,
  alt: SITE_NAME,
};

// A child segment's `openGraph` fully replaces the parent's (shallow merge),
// so every page must build the complete object.
export function buildOpenGraph(overrides = {}) {
  return {
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
    type: 'website',
    locale: SITE_LOCALE,
    siteName: SITE_NAME,
    images: [OG_IMAGE],
    ...overrides,
  };
}
