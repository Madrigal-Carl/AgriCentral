import logoAsset from "@/assets/logo.png";

// Small centered card for the public one-off pages (email verification, unauthorized). Always light.
export function AuthCard({ title, children }) {
  return (
    <div className="grid min-h-screen place-items-center bg-[#f6f7f5] px-4 py-10">
      <div className="w-full max-w-md rounded-lg border border-[#e5e7eb] bg-white p-6 text-center shadow-sm sm:p-8">
        <img src={logoAsset} alt="AgriCentral" className="mx-auto mb-5 h-12 w-auto" />
        <h1 className="mb-2 text-xl font-semibold text-[#111827]">{title}</h1>
        <div className="text-sm leading-relaxed text-[#4b5563]">{children}</div>
      </div>
    </div>
  );
}
