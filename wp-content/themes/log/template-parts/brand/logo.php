<?php
/**
 * Chapter 05, the logo: as it is, what the language takes from it, and what is never done to it.
 * Every logo here is log_logo(), the same file the site's header draws.
 */

$wrong = [
	[ 'recolor', 'לא צובעים', 'לא מחליפים את הכתום והאפור, גם לא כדי להתאים לרקע.' ],
	[ 'stretch', 'לא מותחים', 'רוחב וגובה משתנים יחד, תמיד.' ],
	[ 'busy', 'לא על צילום עמוס', 'על צילום מקום: שכבה שקופה שמאפירה, ואז הגרסה הלבנה.' ],
	[ 'rotate', 'לא מסובבים', 'הלוגו תמיד ישר, גם כשהקווים סביבו באלכסון.' ],
];
?>
<?php log_bk_open( '05', 'הלוגו כמו שהוא', 'bk-logo' ); ?>
	<?php log_bk_head( '05', 'הלוגו כמו שהוא', 'שלוש גרסאות לשימוש, תמיד מהקבצים שבתיקיית המותג ולא מעבר לרזולוציה שלהם.' ); ?>
	<ul class="bk-logo__versions">
		<li>
			<div class="bk-frame bk-frame--light"><?php echo log_logo( [ 'variant' => 'color', 'tagline' => true ] ); // phpcs:ignore WordPress.Security.EscapeOutput ?></div>
			<h3>צבע על בהיר</h3><p>הגרסה הראשית, עם שורת השם "לוג - ניהול פרוייקטים בע"מ" מתחת לסימן, רק מרוחב 90 פיקסלים ומעלה. רקע נייר או לבן.</p>
		</li>
		<li>
			<div class="bk-frame bk-frame--night"><?php echo log_logo( [ 'variant' => 'night', 'tagline' => true ] ); // phpcs:ignore WordPress.Security.EscapeOutput ?></div>
			<h3>לבן וכתום על כהה</h3><p>אותה גרסה, עם שורת השם, על רקע אספלט. על צילום מקום: רק מעל שכבה שקופה שמאפירה.</p>
		</li>
		<li>
			<?php // The clear space, measured: the dashed box is the space nothing enters, X on each side is half the mark's height. ?>
			<div class="bk-frame bk-frame--light bk-frame--mark"><span class="bk-logo__clear"><?php echo log_logo( [ 'variant' => 'color' ] ); // phpcs:ignore WordPress.Security.EscapeOutput ?><i class="bk-logo__x bk-logo__x--top" aria-hidden="true">X</i><i class="bk-logo__x bk-logo__x--side" aria-hidden="true">X</i></span></div>
			<h3>סימן בלבד, והמרווח סביבו</h3><p>בלי שורת השם: בפוטר של שקף ופוסט, בפינה השמאלית התחתונה. X, המרווח סביב, הוא חצי מגובה הסימן. מינימום: 40 פיקסלים במסך, 12 מ"מ בדפוס.</p>
		</li>
	</ul>
<?php log_bk_close(); ?>

<?php log_bk_open( '05', 'מהלוגו לשפה', 'bk-anatomy bk-page--hold' ); ?>
	<?php log_bk_head( '05', 'מהלוגו לשפה', 'מהלוגו לוקחים את החיתוך ואת החלפת הצבע. לא את העובי: בשפה הקווים דקים.' ); ?>
	<?php // The mark whole, and two notes beside it: no leader and no line crosses the logo (LOG, 14.12.2026). ?>
	<div class="bk-anatomy__stage">
		<div class="bk-anatomy__logo"><?php echo log_logo( [ 'variant' => 'color' ] ); // phpcs:ignore WordPress.Security.EscapeOutput ?></div>
		<dl class="bk-anatomy__notes">
			<div><dt>הצורה נחתכת.</dt><dd>ה־O בנוי מארבעה רבעים עם חיתוך ישר ביניהם. מכאן העיגול המפוצל.</dd></div>
			<div><dt>הצבע מתחלף באמצע.</dt><dd>אפור הופך לכתום בתוך אותה צורה. מכאן הקו שמחליף צבע.</dd></div>
		</dl>
	</div>
<?php log_bk_close(); ?>

<?php log_bk_open( '05', 'ה־O ככלי', 'bk-otool' ); ?>
	<?php log_bk_head( '05', 'ה־O ככלי', 'ארבעה רבעים הם ארבעה שלבים. ה־O אומר איפה אנחנו, ולכן רק רבע אחד בו כתום. הלוגו עצמו נשאר שלם, בפינה שלו.' ); ?>
	<ol class="bk-otool__row">
		<li>
			<div class="bk-otool__spec bk-otool__spec--steps" aria-hidden="true">
				<?php for ( $i = 1; $i <= 4; $i++ ) : ?>
					<span><?php echo log_bk_quarters( $i ); // phpcs:ignore WordPress.Security.EscapeOutput ?><small><?php echo esc_html( [ 'תכנון', 'אישור', 'הקמה', 'הושלם' ][ $i - 1 ] ); ?></small></span>
				<?php endfor; ?>
			</div>
			<h3>שלב</h3><p>רבע לכל שלב. מה שעבר באפור כהה, השלב שבו אנחנו בכתום, מה שלפנינו בהיר. בטבלה, בכרטיס פרויקט, בציר.</p>
		</li>
		<li>
			<div class="bk-otool__spec bk-otool__spec--chapter" aria-hidden="true"><?php echo log_bk_quarters( 2, 'is-big' ); // phpcs:ignore WordPress.Security.EscapeOutput ?><b>02</b><span>מה למדנו</span></div>
			<h3>פרק</h3><p>המספר בתוך ה־O, הרבע של הפרק בכתום. בשקף סדר יום ובפתיחת חלק.</p>
		</li>
		<li>
			<div class="bk-otool__spec bk-otool__spec--crop" aria-hidden="true"><?php echo log_bk_photo( 'person-3.jpg', '', 'bk-otool__photo' ); // phpcs:ignore WordPress.Security.EscapeOutput ?><i></i></div>
			<h3>חיתוך</h3><p>פינה אחת של צילום נחתכת ברבע עיגול, הפינה שפונה אל הטקסט. אף פעם לא ארבע.</p>
		</li>
		<li>
			<div class="bk-otool__spec bk-otool__spec--here" aria-hidden="true"><span class="bk-otool__bar"><i></i></span><?php echo log_bk_quarters( 2 ); // phpcs:ignore WordPress.Security.EscapeOutput ?><b>08</b><small>/ 24</small></div>
			<h3>איפה אנחנו</h3><p>בפוטר של כל שקף ובכל עמוד של הספר: הרבע של החלק ומספר השקף, מתחת לקו שנפתח בכתום.</p>
		</li>
	</ol>
<?php log_bk_close(); ?>

<?php log_bk_open( '05', 'הלוגו לא משתנה', 'bk-wrong' ); ?>
	<?php log_bk_head( '05', 'הלוגו לא משתנה', 'ארבעה דברים שלא עושים לו. המרווח סביבו והגודל המינימלי בעמוד 16.' ); ?>
	<ul class="bk-wrong__grid">
		<?php foreach ( $wrong as [ $how, $name, $text ] ) : ?>
			<li>
				<div class="bk-frame bk-frame--light bk-wrong__case bk-wrong__case--<?php echo esc_attr( $how ); ?>">
					<i class="bk-wrong__x" aria-hidden="true"></i>
					<?php
					if ( $how === 'busy' ) {
						echo log_bk_photo( 'aerial.jpg', '', 'bk-photo--bleed' ); // phpcs:ignore WordPress.Security.EscapeOutput
					}
					echo log_logo( [ 'variant' => 'color' ] ); // phpcs:ignore WordPress.Security.EscapeOutput
					?>
				</div>
				<h3><?php echo esc_html( $name ); ?></h3><p><?php echo esc_html( $text ); ?></p>
			</li>
		<?php endforeach; ?>
	</ul>
<?php log_bk_close(); ?>
