import Link from "next/link";

const links = [
	{ label: "Hotels", href: "/hotels" },
	{ label: "Rooms", href: "/rooms" },
	{ label: "Transport", href: "/transport" },
	{ label: "My reservations", href: "/profile/reservations" },
	{ label: "Contact", href: "/contact" },
];

export function Footer() {
	return (
		<footer className="border-t border-white/10 bg-charcoal text-ivory">
			<div className="mx-auto grid max-w-7xl gap-10 px-6 py-12 sm:px-8 md:grid-cols-[1.2fr_1fr] lg:px-12">
				<div>
					<Link
						href="/"
						aria-label="Nova Reservations home"
						className="inline-flex flex-col leading-none"
					>
						<span className="font-serif text-2xl font-semibold tracking-[0.2em]">
							NOVA
						</span>
						<span className="mt-1 text-[9px] uppercase tracking-[0.24em] text-amber">
							Reservations
						</span>
					</Link>
					<p className="mt-4 max-w-md text-sm leading-6 text-ivory/65">
						Find your next stay and manage your reservation with Nova.
					</p>
				</div>

				<nav aria-label="Footer" className="md:justify-self-end">
					<h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-amber">
						Explore
					</h2>
					<ul className="mt-4 grid grid-cols-2 gap-x-8 gap-y-3">
						{links.map((link) => (
							<li key={link.href}>
								<Link
									href={link.href}
									className="text-sm text-ivory/70 transition-colors hover:text-ivory focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber"
								>
									{link.label}
								</Link>
							</li>
						))}
					</ul>
				</nav>

				<div className="border-t border-white/10 pt-5 text-xs text-ivory/50 md:col-span-2">
					© {new Date().getFullYear()} Nova Reservations.
				</div>
			</div>
		</footer>
	);
}
