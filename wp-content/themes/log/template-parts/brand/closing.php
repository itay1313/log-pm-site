<?php
/**
 * Chapter 14 and the way out: what is never done, four things to remember, and the last sheet.
 */
?>
<?php
// What is never done, each drawn wrong and struck through: [the wrong specimen, the rule].
$donts = [
	[ '<span class="bk-dont__colours"><i></i><i></i><i></i></span>', 'לא מוסיפים צבע שלישי בשביל גיוון.' ],
	[ '<span class="bk-dont__logo">' . log_logo( [ 'variant' => 'color' ] ) . '</span>', 'לא צובעים, לא מותחים ולא מציירים מחדש את הלוגו.' ],
	[ '<span class="bk-dont__dots">כותרת<i></i> שנייה<i></i></span>', 'לא שתי נקודות בכותרת. במפה פרויקט הוא ה־O, לא נקודה.' ],
	[ log_bk_photo( 'person-5.jpg', '', 'bk-dont__face' ) . '<i class="bk-dont__over"></i>', 'לא קווים על פנים של אנשים.' ],
	[ '<span class="bk-dont__thick">כותרת</span>', 'לא קווים עבים ולא מסגרות מלאות. פינה מעוגלת רק בקו דק.' ],
	[ '<span class="bk-dont__out"><b>תווית ארוכה שיוצאת מהגרף</b><i style="--v:.5"></i><i style="--v:.8"></i><i style="--v:.35"></i></span>', 'לא טקסט שיוצא מהמסגרת, גם לא תווית של גרף.' ],
	[ '<span class="bk-dont__ring"><i></i></span>', 'לא עיגול עם טבעת סביב נקודה.' ],
	[ '<span class="bk-dont__stub"><i></i></span>', 'לא קו שעוצר באמצע העמוד בלי סיבה.' ],
];
?>
<?php log_bk_open( '14', 'מה לא עושים', 'bk-donts' ); ?>
	<?php log_bk_head( '14', 'מה לא עושים', 'כל טעות כאן צוירה בכוונה, ונמחקה בקו.' ); ?>
	<ul class="bk-donts__grid">
		<?php foreach ( $donts as [ $spec, $rule ] ) : ?>
			<li>
				<div class="bk-dont" aria-hidden="true"><?php echo $spec; // phpcs:ignore WordPress.Security.EscapeOutput -- built above ?></div>
				<p><?php echo esc_html( $rule ); ?></p>
			</li>
		<?php endforeach; ?>
	</ul>
<?php log_bk_close(); ?>

<section class="bk-page bk-page--night bk-remember" id="end" data-chapter="" aria-label="ארבעה דברים לזכור">
	<?php echo log_bk_photo( 'aerial-night.jpg', '', 'bk-photo--bleed', 'dark' ); // phpcs:ignore WordPress.Security.EscapeOutput ?>
	<?php echo log_bk_cross(); // phpcs:ignore WordPress.Security.EscapeOutput ?>
	<header class="bk-head">
		<p class="bk-kicker"><b>ספר המותג</b> · לסיום</p>
		<?php log_bk_title( 'ארבעה דברים לזכור' ); ?>
	</header>
	<?php
	log_bk_rows( [
		[ 'אמיתי', 'האנשים שלנו, באור טבעי, והפרויקטים שלנו.' ],
		[ 'קו אחד דק', 'אותו עובי לכל הקווים, עד הקצה.' ],
		[ 'כתום אחד', 'נקודה כתומה סוגרת את הכותרת, ועוד אחת במפגש של קווים. לא יותר.' ],
		[ 'מקום או אדם', 'צילום מקום עם טקסט מקבל שכבה שמאפירה. צילום אדם נשאר נקי, בצבע.' ],
	] );
	?>
</section>

<section class="bk-page bk-page--night bk-end" data-chapter="" aria-label="סוף הספר">
	<?php echo log_bk_photo( 'night-city.jpg', '', 'bk-photo--bleed', 'dark' ); // phpcs:ignore WordPress.Security.EscapeOutput ?>
	<?php echo log_bk_cross(); // phpcs:ignore WordPress.Security.EscapeOutput ?>
	<div class="bk-end__logo"><?php echo log_logo( [ 'variant' => 'night' ] ); // phpcs:ignore WordPress.Security.EscapeOutput ?></div>
	<?php // The way back to the cover: LOG's O with a line going up through it to its dot. src/brand/main.js drives there. ?>
	<a class="bk-again" href="#start">
		<?php echo log_circle( 'split', '<svg class="bk-again__road" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 21V6"/><circle cx="12" cy="5" r="2.5"/></svg>', [ 'draw' => '' ] ); // phpcs:ignore WordPress.Security.EscapeOutput -- built in log_circle() ?>
		<span class="bk-again__text"><b>חזרה להתחלה</b><small>אל השער של הספר</small></span>
	</a>
</section>
