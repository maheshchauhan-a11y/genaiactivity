import { useEffect, useRef, useState } from 'react';
import { Download, Printer, RotateCcw, Sparkles } from 'lucide-react';

interface CertificateViewProps {
  onRestartGame: () => void;
}

function drawCertificateCanvas(canvas: HTMLCanvasElement, participantName: string, formattedDate: string) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const W = 1920;
  const H = 1280;
  canvas.width = W;
  canvas.height = H;

  // 1. Deep dark navy background
  const bgGrad = ctx.createLinearGradient(0, 0, W, H);
  bgGrad.addColorStop(0, '#060C1A');
  bgGrad.addColorStop(0.5, '#0B162C');
  bgGrad.addColorStop(1, '#071022');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // 2. Subtle AI-inspired circuitry corner patterns
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
  ctx.lineWidth = 2;
  const circuits: [number, number][][] = [
    [[90, 220], [220, 220], [270, 270], [410, 270]],
    [[90, 260], [180, 260], [225, 305], [320, 305]],
    [[W - 90, 220], [W - 220, 220], [W - 270, 270], [W - 410, 270]],
    [[W - 90, 260], [W - 180, 260], [W - 225, 305], [W - 320, 305]],
    [[90, H - 220], [220, H - 220], [270, H - 270], [390, H - 270]],
    [[W - 90, H - 220], [W - 220, H - 220], [W - 270, H - 270], [W - 390, H - 270]],
  ];
  for (const line of circuits) {
    ctx.beginPath();
    line.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.stroke();
    const last = line[line.length - 1];
    ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
    ctx.beginPath();
    ctx.arc(last[0], last[1], 6, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. Outer & inner gold decorative borders
  ctx.strokeStyle = '#E5B84B';
  ctx.lineWidth = 6;
  ctx.strokeRect(48, 48, W - 96, H - 96);

  ctx.strokeStyle = 'rgba(229, 184, 75, 0.4)';
  ctx.lineWidth = 2;
  ctx.strokeRect(72, 72, W - 144, H - 144);

  // Corner geometric diamonds
  const corners: [number, number][] = [
    [72, 72],
    [W - 72, 72],
    [72, H - 72],
    [W - 72, H - 72],
  ];
  ctx.fillStyle = '#E5B84B';
  for (const [cx, cy] of corners) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-10, -10, 20, 20);
    ctx.restore();
  }

  // 4. Superhero Shield Emblem at top center
  const sx = W / 2;
  const sy = 195;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(sx, sy - 64);
  ctx.lineTo(sx + 56, sy - 42);
  ctx.lineTo(sx + 56, sy + 6);
  ctx.quadraticCurveTo(sx + 56, sy + 48, sx, sy + 68);
  ctx.quadraticCurveTo(sx - 56, sy + 48, sx - 56, sy + 6);
  ctx.lineTo(sx - 56, sy - 42);
  ctx.closePath();
  ctx.fillStyle = '#111E3A';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#E5B84B';
  ctx.stroke();

  // Star inside shield
  ctx.fillStyle = '#F5C451';
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 28 : 12;
    const angle = (Math.PI / 5) * i - Math.PI / 2;
    const px = sx + Math.cos(angle) * r;
    const py = sy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 5. Typography — exact Section 18 text
  ctx.textAlign = 'center';

  ctx.fillStyle = '#E5B84B';
  ctx.font = '700 28px Outfit, sans-serif';
  ctx.fillText('TUMO MUMBAI  ·  GENERATIVE AI EXPERIENCE', W / 2, 320);

  ctx.fillStyle = '#F8FAFC';
  ctx.font = '800 58px Outfit, sans-serif';
  ctx.fillText('CERTIFICATE OF ACHIEVEMENT', W / 2, 398);

  // Subtle gold divider
  ctx.strokeStyle = 'rgba(229, 184, 75, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 260, 434);
  ctx.lineTo(W / 2 + 260, 434);
  ctx.stroke();

  ctx.fillStyle = '#38BDF8';
  ctx.font = '700 30px Outfit, sans-serif';
  ctx.fillText('AI AGENT DEBUGGER', W / 2, 492);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '400 28px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('This certificate is proudly presented to', W / 2, 575);

  // Participant's exact name (dynamic font sizing for long names)
  let nameFontSize = 78;
  ctx.font = `800 ${nameFontSize}px Outfit, sans-serif`;
  while (ctx.measureText(participantName).width > W - 360 && nameFontSize > 40) {
    nameFontSize -= 4;
    ctx.font = `800 ${nameFontSize}px Outfit, sans-serif`;
  }
  ctx.fillStyle = '#FDE68A';
  ctx.fillText(participantName, W / 2, 682);

  // Underline beneath name
  ctx.strokeStyle = 'rgba(229, 184, 75, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 380, 720);
  ctx.lineTo(W / 2 + 380, 720);
  ctx.stroke();

  // Achievement citation (2 wrapped lines)
  ctx.fillStyle = '#E2E8F0';
  ctx.font = '400 28px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(
    'For successfully debugging an AI agent and demonstrating responsible AI,',
    W / 2,
    804
  );
  ctx.fillText('human oversight and collaborative problem-solving.', W / 2, 848);

  // Footer info (no invented signatures, no invented accreditation)
  ctx.fillStyle = '#E5B84B';
  ctx.font = '700 26px Outfit, sans-serif';
  ctx.fillText('SUPERHERO DISPATCH', W / 2, 980);

  ctx.fillStyle = '#94A3B8';
  ctx.font = '500 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Right Hero. Right Mission.', W / 2, 1020);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '500 22px "JetBrains Mono", monospace';
  ctx.fillText(`Date: ${formattedDate}`, W / 2, 1105);

  ctx.fillStyle = '#64748B';
  ctx.font = '400 18px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Educational Activity Completion Certificate · TUMO Mumbai', W / 2, 1158);
}

export function CertificateView({ onRestartGame }: CertificateViewProps) {
  const [nameInput, setNameInput] = useState('');
  const [confirmedName, setConfirmedName] = useState<string | null>(null);
  const [certificateDataUrl, setCertificateDataUrl] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const formattedDate = new Date().toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  useEffect(() => {
    if (!confirmedName || !canvasRef.current) return;
    const render = async () => {
      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready;
      }
      if (!canvasRef.current) return;
      drawCertificateCanvas(canvasRef.current, confirmedName, formattedDate);
      setCertificateDataUrl(canvasRef.current.toDataURL('image/png'));
    };
    render();
  }, [confirmedName, formattedDate]);

  const handleGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = nameInput.trim();
    if (!trimmed) return;
    setConfirmedName(trimmed);
  };

  const handleDownload = () => {
    if (!certificateDataUrl || !confirmedName) return;
    const a = document.createElement('a');
    a.href = certificateDataUrl;
    a.download = `TUMO-Mumbai-Superhero-Dispatch-${confirmedName.replace(/\s+/g, '-')}.png`;
    a.click();
  };

  const handlePrint = () => {
    window.print();
  };

  if (!confirmedName) {
    return (
      <div className="mx-auto max-w-2xl pb-16">
        <section className="rounded-2xl border border-slate-800 bg-[#0D1628] p-8 space-y-6">
          <div className="space-y-2">
            <div className="text-xs font-medium text-amber-400">Personalised Achievement Certificate</div>
            <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
              Enter Your Name for Your Certificate
            </h1>
            <p className="text-sm leading-relaxed text-slate-300">
              Congratulations on completing the TUMO Mumbai Superhero Dispatch challenge! Please enter your name to
              receive your personalised achievement certificate.
            </p>
          </div>

          <form onSubmit={handleGenerate} className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="participant-name-input" className="block text-sm font-medium text-slate-200">
                Your Full Name (exact spelling)
              </label>
              <input
                id="participant-name-input"
                type="text"
                required
                maxLength={64}
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="e.g., Aarav Sharma"
                className="w-full rounded-xl border border-slate-700 bg-[#070D19] px-4 py-3 text-base text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={!nameInput.trim()}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-6 py-3 text-sm font-semibold text-slate-950 transition-colors hover:bg-amber-300 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sparkles className="h-4 w-4" />
              <span>Create Certificate</span>
            </button>
          </form>
        </section>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-8 pb-16">
      {/* Offscreen canvas used to render crisp 1920x1280 PNG */}
      <canvas ref={canvasRef} className="hidden" />

      <section className="rounded-2xl border border-slate-800 bg-[#0D1628] p-6 md:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 no-print">
          <div>
            <div className="text-xs font-medium text-amber-400">Personalised Achievement Certificate</div>
            <h1 className="font-display text-2xl font-bold text-white">
              Certificate Ready for {confirmedName}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {certificateDataUrl && (
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-amber-300 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="h-4 w-4" />
                <span>Download PNG</span>
              </button>
            )}
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#111C33] px-4 py-2.5 text-sm font-medium text-slate-200 transition-colors hover:border-slate-500 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="h-4 w-4" />
              <span>Print</span>
            </button>
          </div>
        </div>

        {certificateDataUrl && (
          <div className="overflow-hidden rounded-xl border border-amber-400/30 bg-[#060C1A]">
            <img
              src={certificateDataUrl}
              alt={`TUMO Mumbai Certificate of Achievement for ${confirmedName}`}
              className="w-full h-auto block"
            />
          </div>
        )}
      </section>

      {/* End Game & Restart */}
      <section className="rounded-2xl border border-slate-800 bg-[#0D1628] p-8 text-center space-y-4 no-print">
        <div className="text-xs font-semibold tracking-wider text-emerald-400">MISSION COMPLETE</div>
        <h2 className="font-display text-2xl font-bold text-white">
          “Thank you for visiting TUMO Mumbai and experiencing the power of responsible Generative AI.”
        </h2>
        <div className="pt-2">
          <button
            type="button"
            onClick={onRestartGame}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#111C33] px-6 py-3 text-sm font-semibold text-white transition-colors hover:border-amber-400 hover:text-amber-300 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Restart Game</span>
          </button>
        </div>
      </section>
    </div>
  );
}
