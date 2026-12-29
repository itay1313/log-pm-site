<?php
/**
 * The 3D map's own markup, wherever it stands: the home page and /projects (src/hero/map3d.js mounts into it).
 *
 * $args:
 *   label  what the map is, for a screen reader
 *   areas  [ key => label ]: the buttons that choose a group (home)
 *   next   escaped HTML: the way on down the page (home)
 */
?>
	<div class="hero-stage" role="region" aria-label="<?php echo esc_attr( $args['label'] ?? 'מפת הפרויקטים של לוג בתלת-ממד, צפון למעלה. גרירה מזיזה, גלילה מקרבת ומרחיקה. כל סימן הוא כפתור עם שם הפרויקט; Enter מתקרב אליו ו-Esc חוזר.' ); ?>"></div>
	<div class="hero-labels" aria-hidden="true"></div>
	<p class="hero__loading" role="status"><?php echo log_ring_glyph(); // phpcs:ignore WordPress.Security.EscapeOutput -- built in log_ring_glyph() ?><span>טוענים את המפה…</span></p>
	<?php
	// The map's instruments, one panel (itay, 29.12.2026: "part of the cockpit's instrument panel"): a dial for every group,
	// whose needle shows its share of the projects on the map (hero.js sets --v), and under them which way is north, how
	// near, and whose data it is. A dial is a button: pressed, its needle turns orange and the map shows that group alone.
	?>
	<div class="hero-panel<?php echo empty( $args['areas'] ) ? ' hero-panel--low' : ''; ?>">
		<?php if ( ! empty( $args['areas'] ) ) : ?>
			<div class="hero-areas" role="group" aria-label="מה מוצג על המפה">
				<?php foreach ( $args['areas'] as $key => $label ) : ?>
					<button type="button" class="hero-area" data-area="<?php echo esc_attr( $key ); ?>" aria-pressed="false"><svg class="dial" viewBox="0 0 64 64" aria-hidden="true"><path class="dial__track" d="M12.2 51.8A28 28 0 1 1 51.8 51.8"/><path class="dial__on" pathLength="100" d="M12.2 51.8A28 28 0 1 1 51.8 51.8"/><path class="dial__ticks" d="M12.2 51.8l3.5-3.5M6.1 21.3l4.6 1.9M32 4v5M57.9 21.3l-4.6 1.9M51.8 51.8l-3.5-3.5"/><path class="dial__needle" d="M32 32V13"/><circle class="dial__pin" cx="32" cy="32" r="3.5"/></svg><span><?php echo esc_html( $label ); ?></span></button>
				<?php endforeach; ?>
			</div>
		<?php endif; ?>
		<div class="hero-bar">
			<button type="button" class="hero-compass" disabled aria-label="צפון למעלה: חזרה לתצוגת הפתיחה"><svg viewBox="0 0 28 36" aria-hidden="true"><text x="14" y="11" text-anchor="middle">צ</text><path d="M14 20 V36"/><circle cx="14" cy="19" r="3"/></svg></button>
			<div class="hero-zoom" role="group" aria-label="זום">
				<button type="button" class="hero-zoom__in" aria-label="התקרבות"><i class="icon icon--plus" aria-hidden="true"></i></button>
				<button type="button" class="hero-zoom__out" aria-label="התרחקות"><i class="icon icon--minus" aria-hidden="true"></i></button>
			</div>
			<?php get_template_part( 'template-parts/map-credit' ); ?>
		</div>
	</div>
	<?php if ( ! empty( $args['areas'] ) ) : ?><p class="screen-reader-text hero-said" role="status"></p><?php endif; ?>
	<?php echo $args['next'] ?? ''; // phpcs:ignore WordPress.Security.EscapeOutput -- escaped by the caller ?>
	<div class="hero-pins"></div>
	<?php // What the camera came down to: the project's name and its facts, on the start side, set like "how we work" (hero/map3d.js). ?>
	<div class="hero-focus" role="region" aria-label="הפרויקט במפה" hidden></div>
