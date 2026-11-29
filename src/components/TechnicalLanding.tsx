import { ArrowRight, Cloud, Download, LockKeyhole, Mic, Smartphone } from 'lucide-react';
import './TechnicalLanding.css';

export default function TechnicalLanding({androidHref}: {androidHref: string}) {
  return (
    <section id="technology" className="lulu-technical" aria-labelledby="lulu-technical-title">
      <div className="lulu-technical-inner">
        <h2 id="lulu-technical-title">How LuLu works</h2>
        <p className="lulu-technical-intro">Write or speak naturally. LuLu can identify details in supported entries and prepare a concealed copy, while private originals remain protected on your device.</p>

        <div className="lulu-technical-flow" aria-label="Processing flow">
          <article><h3>Capture</h3><p>Type, dictate, or use live voice. Voice-to-voice support covers English and Afrikaans. Mixed-language entries may need review.</p></article>
          <ArrowRight aria-hidden="true" />
          <article><h3>Review</h3><p>Local processing is available for supported content. The demo’s Decisions review uses cloud processing and sends only the reviewed, pseudonymised text.</p></article>
          <ArrowRight aria-hidden="true" />
          <article><h3>Keep control</h3><p>Review the result, correct it, and choose what to save or share. The model’s result is advisory and can be wrong.</p></article>
        </div>

        <div className="lulu-technical-details">
          <article><Cloud aria-hidden="true"/><h3>Cloud review in the demo</h3><p>Decisions runs through an authenticated server route. The Decisions request contains the reviewed copy and its stated purpose. The separate cloud concealment option sends the selected writing for processing. Review each copy for identifying details.</p></article>
          <article><LockKeyhole aria-hidden="true"/><h3>Local and offline options</h3><p>Built-in local processing can run without sending text to the cloud when that local path is selected. Offline availability depends on the downloaded model and device; it is not the demo’s default.</p></article>
          <article><Mic aria-hidden="true"/><h3>Voice, with clear limits</h3><p>Lu can speak, listen, and read aloud in real-time voice sessions, and dictation can add supported entry content. English and Afrikaans are verified for voice-to-voice; other languages and code-switching are unverified.</p></article>
        </div>

        <p className="lulu-technical-stack"><strong>Built with</strong> React · TypeScript · Vite · Firebase · Capacitor. Web saves as an app where supported. The local processor has been tested in a browser. Availability varies by device and installed model.</p>
        <nav className="lulu-technical-downloads" aria-label="Get LuLu">
          <a href="/?auth=signin"><Smartphone aria-hidden="true"/> Open the web app</a>
          <a href={androidHref}><Download aria-hidden="true"/> Android preview APK</a>
          <a href="https://github.com/ThisIsPhila/LuLu/blob/main/docs/mobile-installation.md">iOS source-build instructions</a>
        </nav>
      </div>
    </section>
  );
}
