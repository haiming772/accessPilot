type RecognitionConstructor = new () => SpeechRecognition;

declare global {
  interface Window {
    SpeechRecognition?: RecognitionConstructor;
    webkitSpeechRecognition?: RecognitionConstructor;
  }
}

export type TranscriptListener = (text: string) => void;

export class SpeechToText {
  private recognition: SpeechRecognition | null = null;
  private listener: TranscriptListener | null = null;
  private active = false;

  constructor(private locale: string) {
    const Ctor = window.SpeechRecognition ?? window.webkitSpeechRecognition;
    if (Ctor) {
      this.recognition = new Ctor();
      this.recognition.lang = locale;
      this.recognition.interimResults = true;
      this.recognition.maxAlternatives = 1;
      this.recognition.addEventListener("result", (event) => {
        const transcript = Array.from(event.results)
          .map((result) => result[0]?.transcript ?? "")
          .join(" ")
          .trim();
        if (this.listener) {
          this.listener(transcript);
        }
      });
      this.recognition.addEventListener("end", () => {
        if (this.active) {
          this.recognition?.start();
        }
      });
    }
  }

  isSupported(): boolean {
    return Boolean(this.recognition);
  }

  onTranscript(callback: TranscriptListener): void {
    this.listener = callback;
  }

  start(): void {
    if (!this.recognition) {
      return;
    }
    this.active = true;
    this.recognition.start();
  }

  stop(): void {
    this.active = false;
    this.recognition?.stop();
  }
}
