export function LoadingScreen({ label = "Loading..." }) {
  return (
    <div className="fixed inset-0 flex flex-col items-center justify-center bg-[#0f1117]">
      <div className="size-6 animate-spin rounded-full border-2 border-gray-600 border-t-blue-500" />
      <p className="mt-3 text-sm text-gray-400">{label}</p>
    </div>
  );
}
