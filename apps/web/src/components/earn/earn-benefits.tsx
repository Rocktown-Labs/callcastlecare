import { Clock, DollarSign, Smartphone, TrendingUp } from "lucide-react";

const benefits = [
  {
    color: "text-lime-300",
    description:
      "Independent Pros claim 2-hour ZIP route blocks that fit their week. Field Crew members work a set company schedule.",
    icon: Clock,
    title: "Work on a schedule that fits",
  },
  {
    color: "text-sky-300",
    description:
      "Independent Pros start at 60% per job and reach 80% at Elite. Field Crew seats are paid company roles that open as routes grow.",
    icon: DollarSign,
    title: "Pay that grows with quality",
  },
  {
    color: "text-violet-300",
    description:
      "Pros bring a vehicle and their own gear, and CastleCare can supply missing kit. Field Crew gets the van, equipment, and training.",
    icon: Smartphone,
    title: "Clear setup on either track",
  },
  {
    color: "text-amber-300",
    description:
      "Quality scores unlock better routes and higher tiers. New crew seats open as local revenue supports them.",
    icon: TrendingUp,
    title: "Built for growth",
  },
] as const;

export default function EarnBenefits() {
  return (
    <section className="border-y border-white/5 bg-[#080c16] py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto mb-12 max-w-3xl text-center">
          <h2 className="text-3xl font-bold text-white sm:text-4xl">
            Why provide services with CastleCare?
          </h2>
          <p className="mt-4 text-lg leading-8 text-white/55">
            We are building a network that respects your time, values your
            effort, and pays you what you are worth.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {benefits.map(({ color, description, icon: Icon, title }) => (
            <article
              className="rounded-3xl border border-white/10 bg-white/[0.04] p-6 transition-colors hover:border-lime-300/40"
              key={title}
            >
              <div className="mb-5 inline-flex size-12 items-center justify-center rounded-2xl border border-white/10 bg-slate-950">
                <Icon className={`size-6 ${color}`} />
              </div>
              <h3 className="text-lg font-semibold text-white">{title}</h3>
              <p className="mt-3 text-sm leading-6 text-white/60">
                {description}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
