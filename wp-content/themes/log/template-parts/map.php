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
	// The map's instruments stand as LOG's own page does (29.12.2026): one thin line across the window, words under it, and one
	// dot. The dot is the instrument: it rests where the lines cross, and goes to stand over the group that was chosen
	// (hero.js sets --slide). Near, far and whose data it is are bare signs on the words' line; north joins them
	// only once the map has moved, as the way back.
	?>
	<div class="hero-panel<?php echo empty( $args['areas'] ) ? ' hero-panel--low' : ''; ?>">
		<?php if ( ! empty( $args['areas'] ) ) : ?><span class="hero-rail" aria-hidden="true"><i class="hero-rail__h"></i><i class="hero-rail__v"></i><i class="hero-rail__dot"></i></span><?php endif; ?>
		<div class="hero-bar">
			<button type="button" class="hero-compass" disabled aria-label="צפון למעלה: חזרה לתצוגת הפתיחה"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1 V7.5"/><text x="12" y="21" text-anchor="middle">צ</text></svg></button>
			<?php get_template_part( 'template-parts/map-credit' ); ?>
			<div class="hero-zoom" role="group" aria-label="זום">
				<button type="button" class="hero-zoom__in" aria-label="התקרבות"><i class="icon icon--plus" aria-hidden="true"></i></button>
				<button type="button" class="hero-zoom__out" aria-label="התרחקות"><i class="icon icon--minus" aria-hidden="true"></i></button>
			</div>
		</div>
		<?php if ( ! empty( $args['areas'] ) ) : ?>
			<div class="hero-areas" role="group" aria-label="מה מוצג על המפה">
				<?php foreach ( $args['areas'] as $key => $label ) : ?>
					<button type="button" class="hero-area" data-area="<?php echo esc_attr( $key ); ?>" aria-pressed="false"><?php echo esc_html( $label ); ?></button>
				<?php endforeach; ?>
			</div>
		<?php endif; ?>
	</div>
	<?php if ( ! empty( $args['areas'] ) ) : ?><p class="screen-reader-text hero-said" role="status"></p><?php endif; ?>
	<?php echo $args['next'] ?? ''; // phpcs:ignore WordPress.Security.EscapeOutput -- escaped by the caller ?>
	<div class="hero-pins"></div>
	<?php // What the camera came down to: the project's name and its facts, on the start side, set like "how we work" (hero/map3d.js). ?>
	<div class="hero-focus" role="region" aria-label="הפרויקט במפה" hidden></div>
