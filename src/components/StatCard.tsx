interface StatCardProps {
  title: string;
  value: string;
  color?: string;
  valueColor?: string;
}

export default function StatCard({
  title,
  value,
  color = "from-blue-500 to-cyan-500",
  valueColor = "text-white",
}: StatCardProps) {
  return (
    <div
      className="
      relative
      overflow-hidden
      rounded-3xl
      border
      border-slate-800
      bg-slate-900/80
      backdrop-blur-xl
      p-6
      transition-all
      duration-300
      cursor-pointer
      hover:scale-[1.03]
      hover:border-slate-700
      hover:shadow-[0_0_55px_rgba(59,130,246,0.25)]
    "
    >
      <div
        className={`absolute top-0 left-0 w-full h-1 bg-gradient-to-r ${color}`}
      />

      <div className="relative z-10">
        <p className="text-slate-400 text-sm font-medium mb-3">
          {title}
        </p>

        <h3
          className={`text-3xl md:text-4xl font-bold tracking-tight ${valueColor}`}
        >
          {value}
        </h3>
      </div>
    </div>
  );
}