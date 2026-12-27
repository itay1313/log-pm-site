<?php
/**
 * The two twin buttons (spec v6 §6): "ניהול פרויקטים" and "חברת הבקרה", one on each side of LOG's O (LOG, 27.12.2026: "a
 * button that speaks the language of our circle"). The O is cut in four as in the logo, two quarters orange. Each world
 * owns the half on its side: point at one, or be in it, and its half is the orange one (header.css). The half is part of
 * the link, so a press on the O goes to the side it was pressed on.
 *
 * It hangs at the header's end side on desktop and rides the bottom edge of the screen on phones.
 */
$state  = log_twin_state();
$worlds = [
	'projects' => [ get_post_type_archive_link( 'log_project' ), log_text( 'twin_projects', 'ניהול פרויקטים', 'option' ), log_text( 'twin_projects_line', 'תכנון וניהול ברמת הרשות והמתחם', 'option' ) ],
	'control'  => [ home_url( '/control/' ), log_text( 'twin_control', 'חברת הבקרה', 'option' ), log_text( 'twin_control_line', 'הבקרה הלאומית בהתחדשות עירונית', 'option' ) ],
];
// A 44 circle of r=20, cut at its four points like the logo's O; "lit" marks the two quarters that are orange there.
$halves = [
	'projects' => '<path class="is-lit" d="M3.13 2.25A20 20 0 0 1 19.75 18.87"/><path d="M19.75 25.13A20 20 0 0 1 3.13 41.75"/>',
	'control'  => '<path class="is-lit" d="M18.87 41.75A20 20 0 0 1 2.25 25.13"/><path d="M2.25 18.87A20 20 0 0 1 18.87 2.25"/>',
];
?>
<nav class="twin-nav" aria-label="שני העולמות של לוג">
	<?php foreach ( $worlds as $key => [ $url, $name, $line ] ) : $on = $state === $key; ?>
		<a class="twin-nav__item twin-nav__item--<?php echo esc_attr( $key ); ?><?php echo $on ? ' is-active' : ''; ?>" href="<?php echo esc_url( $url ); ?>"<?php echo $on ? ' aria-current="page"' : ''; ?>>
			<span class="twin-nav__text"><span class="twin-nav__name"><?php echo esc_html( $name ); ?></span><?php if ( $line ) : ?><span class="twin-nav__line"><?php echo esc_html( $line ); ?></span><?php endif; ?></span>
			<svg class="twin-nav__half" viewBox="0 0 22 44" aria-hidden="true" focusable="false"><?php echo $halves[ $key ]; // phpcs:ignore WordPress.Security.EscapeOutput -- fixed markup above ?></svg>
		</a>
	<?php endforeach; ?>
</nav>
