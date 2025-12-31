/**
 * Web Audio API를 사용한 실시간 오디오 분석
 * RMS(음량) 계산 및 무음 구간 감지
 */

export class AudioAnalyzer {
  private audioContext: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private microphone: MediaStreamAudioSourceNode | null = null;
  private stream: MediaStream | null = null;
  private dataArray: Uint8Array | null = null;
  private isActive = false;

  // 무음 감지 임계값 (500ms 이상)
  private silenceThreshold = 0.01;
  private silenceDuration = 0;
  private lastPeakTime = 0;

  /**
   * 마이크 접근 및 오디오 컨텍스트 초기화
   */
  async start(): Promise<void> {
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      this.analyser = this.audioContext.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyser.smoothingTimeConstant = 0.8;
      
      this.microphone = this.audioContext.createMediaStreamSource(this.stream);
      this.microphone.connect(this.analyser);
      
      const bufferLength = this.analyser.frequencyBinCount;
      this.dataArray = new Uint8Array(bufferLength);
      this.isActive = true;
    } catch (error) {
      console.error('마이크 접근 실패:', error);
      throw error;
    }
  }

  /**
   * 오디오 스트림 중지
   */
  stop(): void {
    this.isActive = false;
    if (this.stream) {
      this.stream.getTracks().forEach(track => track.stop());
    }
    if (this.audioContext && this.audioContext.state !== 'closed') {
      this.audioContext.close();
    }
    this.stream = null;
    this.audioContext = null;
    this.analyser = null;
    this.microphone = null;
    this.dataArray = null;
  }

  /**
   * 현재 RMS(음량) 값을 계산 (0~1 범위)
   */
  getRMS(): number {
    if (!this.isActive || !this.analyser || !this.dataArray) {
      return 0;
    }

    this.analyser.getByteTimeDomainData(this.dataArray);
    
    let sum = 0;
    for (let i = 0; i < this.dataArray.length; i++) {
      const normalized = (this.dataArray[i] - 128) / 128;
      sum += normalized * normalized;
    }
    
    const rms = Math.sqrt(sum / this.dataArray.length);
    return Math.min(rms, 1.0);
  }

  /**
   * 무음 상태인지 확인 (500ms 이상 낮은 음량)
   */
  isSilent(deltaTime: number): boolean {
    const rms = this.getRMS();
    const currentTime = Date.now();
    
    if (rms < this.silenceThreshold) {
      this.silenceDuration += deltaTime;
    } else {
      this.silenceDuration = 0;
      this.lastPeakTime = currentTime;
    }
    
    return this.silenceDuration >= 500; // 500ms 이상 무음
  }

  /**
   * 피크 감지 (말의 빠름/리듬 측정용)
   */
  detectPeak(): boolean {
    const rms = this.getRMS();
    const currentTime = Date.now();
    const isPeak = rms > 0.3 && (currentTime - this.lastPeakTime) > 50; // 50ms 간격
    
    if (isPeak) {
      this.lastPeakTime = currentTime;
    }
    
    return isPeak;
  }
}


