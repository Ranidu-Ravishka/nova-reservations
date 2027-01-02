import Link from "next/link";

export function AuthShell({
	eyebrow,
	title,
	description,
	children,
}: {
	eyebrow: string;
	title: string;
	description: string;
	children: React.ReactNode;
}) {
	return (
		<main className="grid min-h-[calc(100dvh-5rem)] bg-cream lg:grid-cols-[1.05fr_0.95fr]">
			<aside
				className="relative hidden min-h-[42rem] overflow-hidden bg-charcoal bg-cover bg-center text-white lg:block"
				style={{
					backgroundImage:
						"linear-gradient(180deg, rgba(23,33,43,.08), rgba(23,33,43,.82)), url('/luxury-hotel-lobby-with-elegant-interior-design-go.jpg')",
				}}
			>
				<div className="absolute inset-x-0 bottom-0 p-12 xl:p-16">
					<p className="text-xs uppercase tracking-[0.28em] text-white/75">
						Nova Reservations · Sri Lanka
					</p>
					<p className="mt-5 max-w-xl font-serif text-4xl leading-tight xl:text-5xl">
						Considered stays, remembered for a lifetime.
					</p>
					<p className="mt-5 max-w-md text-sm leading-6 text-white/75">
						Discover thoughtfully selected places and experiences, shaped around
						the way you travel.
					</p>
				</div>
			</aside>
			<section className="flex items-center justify-center px-5 py-12 sm:px-8 lg:px-12">
				<div className="w-full max-w-md">
					<Link
						href="/"
						className="inline-flex flex-col leading-none text-charcoal"
						aria-label="Nova Reservations home"
					>
						<span className="font-serif text-xl font-semibold tracking-[0.2em]">
							NOVA
						</span>
						<span className="mt-1 text-[9px] font-medium uppercase tracking-[0.24em] text-muted-foreground">
							Reservations
						</span>
					</Link>
					<div className="mt-10">
						<p className="text-xs font-medium uppercase tracking-[0.2em] text-primary">
							{eyebrow}
						</p>
						<h1 className="mt-3 font-serif text-3xl font-medium tracking-tight text-charcoal sm:text-4xl">
							{title}
						</h1>
						<p className="mt-3 text-sm leading-6 text-muted-foreground">
							{description}
						</p>
					</div>
					<div className="mt-8 rounded-2xl border border-border bg-white p-6 shadow-[0_12px_36px_rgba(23,33,43,0.06)] sm:p-8">
						{children}
					</div>
				</div>
			</section>
		</main>
	);
}
