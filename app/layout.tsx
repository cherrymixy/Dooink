import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Dooink',
  description: '말하는 리듬으로 두들을 그리세요',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}


