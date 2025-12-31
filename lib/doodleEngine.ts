/**
 * 두들(낙서) 생성 엔진
 * 음량(RMS)과 무음 상태에 반응하여 절차적으로 선을 생성
 * 추상적인 낙서 스타일로 자유롭게 움직임
 */

import { Point, Stroke } from '@/types';

export class DoodleEngine {
  private strokes: Stroke[] = [];
  private currentStroke: Point[] = [];
  private currentX: number;
  private currentY: number;
  private velocityX = 0;
  private velocityY = 0;
  private direction = 0; // 라디안
  private seed: number;
  private rng: () => number;
  private lastUpdateTime = 0;
  private isDrawing = false;

  constructor(
    private canvasWidth: number,
    private canvasHeight: number,
    seed?: number
  ) {
    // 캔버스 중앙에서 시작
    this.currentX = canvasWidth / 2;
    this.currentY = canvasHeight / 2;
    
    // 시드 기반 RNG (리플레이 일관성)
    this.seed = seed ?? Math.random() * 1000000;
    let rngSeed = this.seed;
    this.rng = () => {
      rngSeed = (rngSeed * 9301 + 49297) % 233280;
      return rngSeed / 233280;
    };
  }

  /**
   * RMS와 무음 상태를 입력받아 두들 상태 업데이트
   */
  update(rms: number, isSilent: boolean, deltaTime: number): void {
    const now = Date.now();
    
    if (this.lastUpdateTime === 0) {
      this.lastUpdateTime = now;
      return;
    }

    // 무음이면 선 끊기
    if (isSilent) {
      if (this.isDrawing && this.currentStroke.length > 0) {
        this.strokes.push({
          points: [...this.currentStroke],
          color: this.getRandomColor(),
          seed: this.seed,
        });
        this.currentStroke = [];
      }
      this.isDrawing = false;
      return;
    }

    // RMS에 따라 선 두께와 속도 결정
    const lineWidth = 2 + rms * 15; // 2~17px
    const speed = 50 + rms * 200; // 50~250px/s
    const jitter = rms * 3; // 흔들림 (0~3px)

    // 방향 업데이트 (약간의 랜덤성 + 이전 속도 유지)
    this.direction += (this.rng() - 0.5) * 0.3; // -0.15 ~ 0.15 라디안 변화
    this.direction += (this.rng() - 0.5) * rms * 0.5; // RMS가 높을수록 더 큰 변화

    // 속도 업데이트
    this.velocityX = Math.cos(this.direction) * speed * (deltaTime / 1000);
    this.velocityY = Math.sin(this.direction) * speed * (deltaTime / 1000);

    // 위치 업데이트 (지터 적용)
    this.currentX += this.velocityX + (this.rng() - 0.5) * jitter;
    this.currentY += this.velocityY + (this.rng() - 0.5) * jitter;

    // 캔버스 경계 처리 (튕기기)
    if (this.currentX < 0 || this.currentX > this.canvasWidth) {
      this.direction = Math.PI - this.direction;
      this.currentX = Math.max(0, Math.min(this.canvasWidth, this.currentX));
    }
    if (this.currentY < 0 || this.currentY > this.canvasHeight) {
      this.direction = -this.direction;
      this.currentY = Math.max(0, Math.min(this.canvasHeight, this.currentY));
    }

    // 점 추가
    this.isDrawing = true;
    this.currentStroke.push({
      x: this.currentX,
      y: this.currentY,
      t: now,
      w: lineWidth,
    });

    this.lastUpdateTime = now;
  }

  /**
   * 랜덤 색상 생성 (어두운 톤)
   */
  private getRandomColor(): string {
    const hue = this.rng() * 360;
    const saturation = 30 + this.rng() * 40; // 30~70%
    const lightness = 40 + this.rng() * 30; // 40~70%
    return `hsl(${hue}, ${saturation}%, ${lightness}%)`;
  }

  /**
   * 현재까지 생성된 모든 스트로크 반환
   */
  getStrokes(): Stroke[] {
    const allStrokes = [...this.strokes];
    if (this.currentStroke.length > 0) {
      allStrokes.push({
        points: [...this.currentStroke],
        color: this.getRandomColor(),
        seed: this.seed,
      });
    }
    return allStrokes;
  }

  /**
   * 초기화
   */
  clear(): void {
    this.strokes = [];
    this.currentStroke = [];
    this.currentX = this.canvasWidth / 2;
    this.currentY = this.canvasHeight / 2;
    this.velocityX = 0;
    this.velocityY = 0;
    this.direction = 0;
    this.isDrawing = false;
    this.lastUpdateTime = 0;
  }

  /**
   * 시드 반환 (저장용)
   */
  getSeed(): number {
    return this.seed;
  }
}
