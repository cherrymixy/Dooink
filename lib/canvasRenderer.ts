/**
 * Canvas 2D 렌더러
 * requestAnimationFrame 기반 실시간 렌더링
 */

import { Stroke } from '@/types';

export class CanvasRenderer {
  private animationFrameId: number | null = null;
  private isRendering = false;
  private backgroundImage: string | null = null;

  constructor(
    private canvas: HTMLCanvasElement,
    private context: CanvasRenderingContext2D
  ) {
    this.setupCanvas();
  }

  /**
   * 배경 이미지 설정
   */
  setBackgroundImage(imageDataUrl: string | null): void {
    this.backgroundImage = imageDataUrl;
    this.drawBackground();
  }

  /**
   * 배경 그리기
   */
  private drawBackground(): void {
    const dpr = window.devicePixelRatio || 1;
    const width = this.canvas.width / dpr;
    const height = this.canvas.height / dpr;

    // 배경 초기화
    this.context.fillStyle = '#0a0a0a';
    this.context.fillRect(0, 0, width, height);

    if (this.backgroundImage) {
      const img = new Image();
      img.onload = () => {
        const imgAspect = img.width / img.height;
        const canvasAspect = width / height;

        let drawWidth = width;
        let drawHeight = height;
        let offsetX = 0;
        let offsetY = 0;

        if (imgAspect > canvasAspect) {
          drawHeight = width / imgAspect;
          offsetY = (height - drawHeight) / 2;
        } else {
          drawWidth = height * imgAspect;
          offsetX = (width - drawWidth) / 2;
        }

        this.context.drawImage(img, offsetX, offsetY, drawWidth, drawHeight);

        // 그레이 오버레이
        this.context.fillStyle = 'rgba(0, 0, 0, 0.2)';
        this.context.fillRect(0, 0, width, height);
      };
      img.src = this.backgroundImage;
    }
  }

  /**
   * 캔버스 초기 설정
   */
  private setupCanvas(): void {
    const dpr = window.devicePixelRatio || 1;
    const rect = this.canvas.getBoundingClientRect();
    
    this.canvas.width = rect.width * dpr;
    this.canvas.height = rect.height * dpr;
    
    this.context.scale(dpr, dpr);
    this.context.fillStyle = 'transparent';
    this.context.fillRect(0, 0, this.canvas.width, this.canvas.height);
  }

  /**
   * 렌더링 루프 시작
   */
  startRender(getStrokes: () => Stroke[]): void {
    if (this.isRendering) return;
    
    this.isRendering = true;
    this.clear();
    
    const render = () => {
      if (!this.isRendering) return;
      
      const strokes = getStrokes();
      this.drawStrokes(strokes);
      
      this.animationFrameId = requestAnimationFrame(render);
    };
    
    render();
  }

  /**
   * 렌더링 중지
   */
  stopRender(): void {
    this.isRendering = false;
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  /**
   * 모든 스트로크 그리기
   * 점진적 드로잉을 위해 매 프레임마다 전체를 다시 그리되,
   * 진행도에 따라 점진적으로 드러나도록 함
   */
  private drawStrokes(strokes: Stroke[]): void {
    const dpr = window.devicePixelRatio || 1;
    const width = this.canvas.width / dpr;
    const height = this.canvas.height / dpr;

    // 배경 다시 그리기
    this.drawBackground();
    
    strokes.forEach(stroke => {
      if (stroke.points.length < 2) return;
      
      this.context.beginPath();
      this.context.strokeStyle = stroke.color;
      this.context.lineCap = 'round';
      this.context.lineJoin = 'round';
      this.context.globalAlpha = 0.7; // 약간 투명하게
      
      const points = stroke.points;
      const dpr = window.devicePixelRatio || 1;
      
      // 첫 점
      const firstPoint = points[0];
      this.context.moveTo(firstPoint.x / dpr, firstPoint.y / dpr);
      
      // 나머지 점들을 부드럽게 연결
      for (let i = 1; i < points.length; i++) {
        const point = points[i];
        const prevPoint = points[i - 1];
        
        // 선 두께는 점의 w 속성 사용
        this.context.lineWidth = point.w / dpr;
        
        // 부드러운 곡선 (quadratic curve)
        if (i < points.length - 1) {
          const nextPoint = points[i + 1];
          const cpX = (point.x + nextPoint.x) / 2 / dpr;
          const cpY = (point.y + nextPoint.y) / 2 / dpr;
          this.context.quadraticCurveTo(
            point.x / dpr,
            point.y / dpr,
            cpX,
            cpY
          );
        } else {
          this.context.lineTo(point.x / dpr, point.y / dpr);
        }
      }
      
      this.context.stroke();
    });
    
    this.context.globalAlpha = 1.0;
  }

  /**
   * 캔버스 초기화
   */
  clear(): void {
    const dpr = window.devicePixelRatio || 1;
    this.context.clearRect(0, 0, this.canvas.width / dpr, this.canvas.height / dpr);
    this.context.fillStyle = 'transparent';
    this.context.fillRect(0, 0, this.canvas.width / dpr, this.canvas.height / dpr);
  }

  /**
   * PNG로 내보내기 (투명 배경)
   */
  exportToPNG(): string {
    return this.canvas.toDataURL('image/png');
  }

  /**
   * 캔버스 크기 업데이트
   */
  resize(): void {
    this.setupCanvas();
  }
}

