import { PawPrint } from "lucide-react";

const pawSteps = [
  { delay: "0ms", top: "10%", left: "8%", rotate: "-18deg" },
  { delay: "180ms", top: "46%", left: "24%", rotate: "8deg" },
  { delay: "360ms", top: "18%", left: "40%", rotate: "-12deg" },
  { delay: "540ms", top: "54%", left: "56%", rotate: "14deg" },
  { delay: "720ms", top: "20%", left: "72%", rotate: "-10deg" },
];

const AppLoader = () => {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-background">
      <div className="flex w-full max-w-xl flex-col items-center gap-8 px-6 text-center">
        <div className="relative h-28 w-full overflow-hidden rounded-3xl border border-primary/15 bg-gradient-to-r from-card via-secondary/35 to-card shadow-lg">
          <div className="absolute inset-y-1/2 right-6 h-px w-[calc(100%-3rem)] -translate-y-1/2 border-t border-dashed border-primary/20" />
          {pawSteps.map((step, index) => (
            <PawPrint
              key={index}
              className="absolute h-8 w-8 text-primary/80"
              style={{
                top: step.top,
                left: step.left,
                transform: `rotate(${step.rotate})`,
                animation: `paw-walk 1200ms ease-in-out infinite`,
                animationDelay: step.delay,
              }}
            />
          ))}
        </div>
        <div>
          <p className="font-display text-2xl font-bold text-foreground">PAWMATE</p>
          <p className="mt-2 text-sm text-muted-foreground">מכינים את השביל לכלבים שלך...</p>
        </div>
      </div>
      <style>{`
        @keyframes paw-walk {
          0%, 100% {
            opacity: 0.22;
            transform: translate3d(0, 8px, 0) scale(0.88);
          }
          45% {
            opacity: 1;
            transform: translate3d(18px, -6px, 0) scale(1);
          }
          70% {
            opacity: 0.72;
            transform: translate3d(34px, 2px, 0) scale(0.95);
          }
        }
      `}</style>
    </div>
  );
};

export default AppLoader;
