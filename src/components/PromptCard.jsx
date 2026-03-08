export default function PromptCard({ text }) {
  return (
    <div className="bg-white rounded-2xl shadow-md px-8 py-6 mx-auto max-w-sm text-center">
      <p className="text-2xl text-gray-700 leading-relaxed font-light">{text}</p>
    </div>
  );
}
