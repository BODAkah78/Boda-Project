/** Transparent chrome-free layout for OBS Browser Source. */
export default function OverlayLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-transparent text-white antialiased">
      {children}
    </div>
  );
}
