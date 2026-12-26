import Link from "next/link";

export default function NewsletterSection() {
	return (
		<section className="relative isolate overflow-hidden bg-charcoal py-20 text-ivory sm:py-24">
			<div
				aria-hidden="true"
				className="absolute inset-0 -z-10 bg-cover bg-center opacity-25"
				style={{
					backgroundImage:
						"url('/luxury-hotel-exterior-night-lights-elegant.jpg')",
				}}
			/>
			<div
				aria-hidden="true"
				className="absolute inset-0 -z-10 bg-linear-to-r from-charcoal via-charcoal/90 to-charcoal/70"
			/>
			<div className="mx-auto flex max-w-7xl flex-col gap-8 px-5 sm:px-8 md:flex-row md:items-end md:justify-between lg:px-12">
				<div className="max-w-2xl">
					<p className="text-sm font-semibold uppercase tracking-[0.2em] text-amber">
						Your next stay
					</p>
					<h2 className="mt-4 font-serif text-4xl leading-tight text-balance sm:text-5xl">
						Find a place that feels like yours.
					</h2>
					<p className="mt-4 max-w-xl leading-7 text-ivory/75">
						Explore the collection and check live room availability for the
						dates that work for you.
					</p>
				</div>
				<Link
					href="/hotels"
					className="inline-flex min-h-12 w-fit items-center justify-center rounded-full bg-amber px-6 font-semibold text-charcoal transition-colors hover:bg-amber/90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber"
				>
					Explore hotels
				</Link>
			</div>
		</section>
	);
}
