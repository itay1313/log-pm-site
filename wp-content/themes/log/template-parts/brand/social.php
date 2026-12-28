<?php
/**
 * Chapter 13: the same language on social networks. Every example is a
 * live miniature (log_bk_mini), drawn with the real lines, type and photographs.
 */

$highlights = [ [ 'logo', 'הלוגו' ], [ 'jobs', 'משרות' ], [ 'people', 'האנשים שלנו' ], [ 'projects', 'פרויקטים' ], [ 'scenes', 'מאחורי הקלעים' ], [ 'dogs', 'כלבי המשרד' ] ];
// Thin white glyphs for the highlight covers, drawn rather than photographed (a photograph of people dates fast): one
// touch of orange each, nothing filled.
$glyph = [
	'jobs'     => '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="8" y="16" width="32" height="22" rx="3"/><path d="M8 26h32"/><path class="is-works" d="M19 16v-4h10v4M22 26v3h4v-3"/></svg>',
	'people'   => '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="18" cy="17" r="5.5"/><path d="M7 38a11 11 0 0 1 22 0"/><circle class="is-works" cx="32" cy="19" r="4.5"/><path class="is-works" d="M25 37.5a8.5 8.5 0 0 1 16 0"/></svg>',
	'projects' => '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M6 40h36M10 40V22h10v18M24 40V10h12v30"/><path class="is-works" d="M28 16h4M28 22h4M28 28h4"/></svg>',
	'scenes'   => '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M8 16v-6h6M34 10h6v6M40 32v6h-6M14 38H8v-6"/><circle class="is-works" cx="24" cy="24" r="4"/></svg>',
	'dogs'     => '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M11 17q4-4 8 0M29 17q4-4 8 0"/><path class="is-works" d="M24 32c-4.5-3-7-5.2-7-7.8a3.2 3.2 0 0 1 7-1 3.2 3.2 0 0 1 7 1c0 2.6-2.5 4.8-7 7.8z"/><path d="M24 32v3M17 34q3.5 4.5 7 1q3.5 3.5 7-1"/></svg>',
];
?>
<?php log_bk_open( '13', 'פוסט וסטורי', 'bk-social' ); ?>
	<?php log_bk_head( '13', 'פוסט וסטורי', 'אותה שפה בריבוע ובמסך מלא. כותרת, קו דק ונקודה.' ); ?>
	<div class="bk-social__cols">
		<ul class="bk-social__frames">
			<li><?php echo log_bk_mini( 'post-person', 0.22, [ 'label' => 'פוסט אנשים' ] ); // phpcs:ignore WordPress.Security.EscapeOutput ?><p class="bk-cap">פוסט אנשים · 1080 על 1350</p></li>
			<li><?php echo log_bk_mini( 'post-place', 0.22, [ 'label' => 'פוסט מקום' ] ); // phpcs:ignore WordPress.Security.EscapeOutput ?><p class="bk-cap">פוסט מקום · 1080 על 1350</p></li>
			<li><?php echo log_bk_mini( 'story', 0.22, [ 'label' => 'סטורי' ] ); // phpcs:ignore WordPress.Security.EscapeOutput ?><p class="bk-cap">סטורי · 1080 על 1920</p></li>
		</ul>
		<?php
		log_bk_rules( [
			[ 'גדלים', 'פוסט 1080 על 1350 (4:5) או 1080 על 1080. סטורי 1080 על 1920.' ],
			[ 'פוסט אנשים', 'צילום בצבע למעלה, פאנל נייר עם כותרת למטה.' ],
			[ 'פוסט מקום', 'צילום אוויר עם שכבה שקופה שמאפירה, כותרת לבנה, קו מחליף צבע.' ],
			[ 'נקודה כתומה', 'אחת סוגרת את הכותרת, ואחת על הקו. לא יותר.' ],
			[ 'שוליים', '80 פיקסלים מכל צד. לא מניחים טקסט בשליש התחתון של סטורי.' ],
			[ 'לוגו', 'סימן בלבד, קטן, בפינה השמאלית התחתונה.' ],
		] );
		?>
	</div>
<?php log_bk_close(); ?>

<?php log_bk_open( '13', 'עיצובים להיילייטס', 'bk-highlights', 'night' ); ?>
	<?php log_bk_head( '13', 'עיצובים להיילייטס', 'אותה מסגרת לכולם: ה־O בצבעי הלוגו. בפנים הלוגו או אייקון בקו לבן דק, עם נגיעה אחת של כתום. בלי צילומים: צילום של אנשים מתיישן מהר, ואייקון לא.' ); ?>
	<ul class="bk-highlights__row">
		<?php foreach ( $highlights as [ $what, $name ] ) : ?>
			<li>
				<?php
				echo log_circle( 'split', $what === 'logo' ? log_logo( [ 'variant' => 'night' ] ) : $glyph[ $what ], [ 'class' => 'is-' . $what ] ); // phpcs:ignore WordPress.Security.EscapeOutput
				?>
				<h3><?php echo esc_html( $name ); ?></h3>
			</li>
		<?php endforeach; ?>
	</ul>
<?php log_bk_close(); ?>

<?php log_bk_open( '13', 'באנר ללינקדאין', 'bk-banner' ); ?>
	<?php log_bk_head( '13', 'באנר ללינקדאין', 'מצויר, לא מצולם: העיר בקווים והתכנית בכתום. בלי לוגו, כי תמונת הפרופיל של הדף היא הלוגו.' ); ?>
	<div class="bk-banner__stage">
		<?php echo log_bk_mini( 'banner', 0.7235, [ 'label' => 'באנר ללינקדאין' ] ); // phpcs:ignore WordPress.Security.EscapeOutput ?>
		<div class="bk-banner__avatar"><?php echo log_logo( [ 'variant' => 'color', 'tagline' => true ] ); // phpcs:ignore WordPress.Security.EscapeOutput ?></div>
	</div>
	<h3>לינקדאין · 1584 על 396</h3>
	<p class="bk-banner__text">הטקסט מימין, בשטח שלינקדאין לא מסתיר בשום מסך. בלי קווי גריד ובלי נקודות מסביב: קו אחד מתחת לכותרת, שנגמר בנקודה. בתמונה: הבאנר בדף החברה, עם תמונת הפרופיל.</p>
<?php log_bk_close(); ?>

<?php log_bk_open( '13', 'פייסבוק', 'bk-fb' ); ?>
	<?php log_bk_head( '13', 'פייסבוק', 'תמונת נושא, 851 על 315: כותרת ומשפט על נייר, צילום בצד השני, והקו נגמר בנקודה בקצה הצילום.' ); ?>
	<?php echo log_bk_mini( 'facebook', 1.3466, [ 'label' => 'תמונת נושא לפייסבוק' ] ); // phpcs:ignore WordPress.Security.EscapeOutput ?>
<?php log_bk_close(); ?>

<?php
// The email signature, rebuilt from the one LOG sends today (6.12.2026), with the same load: greeting, name, role,
// address, phone, site, the logo with its name line, and the button to the open jobs. Shown at its real width, 600,
// at the foot of a message. The person here is a placeholder; LOG's address and site are its own.
?>
<?php log_bk_open( '13', 'חתימה למייל', 'bk-mailsign' ); ?>
	<figure class="bk-mail" role="img" aria-label="הודעת מייל קצרה, ובסופה החתימה של לוג: ברכה, שם ותפקיד מעל קו שנגמר בנקודה כתומה, כתובת, טלפון ואתר, הלוגו עם שורת השם, וכפתור כהה למשרות הפתוחות.">
		<div class="bk-mail__head" aria-hidden="true">
			<p><small>מאת</small>שם פרטי ומשפחה</p>
			<p><small>נושא</small>לוח זמנים מעודכן להגשת התכנית</p>
		</div>
		<div class="bk-mail__body" aria-hidden="true">
			<p>היי,</p>
			<p>מצרף את לוח הזמנים המעודכן. הדיון נקבע ל־14.1, וכל המסמכים יוגשו עד 31.12.</p>
			<div class="bk-sig">
				<p class="bk-sig__hi">בברכה,</p>
				<p class="bk-sig__name"><b>שם פרטי ומשפחה</b><span>מנהל תפעול ומשאבי אנוש</span></p>
				<?php echo log_line( 'dot', [ 'draw' => '' ] ); // phpcs:ignore WordPress.Security.EscapeOutput ?>
				<div class="bk-sig__foot">
					<div class="bk-sig__contact">
						<span>רח' הארבעה 18 א', תל אביב-יפו</span>
						<p><span><small>נייד</small><bdi>050-0000000</bdi></span><span><bdi>log-pm.co.il</bdi></span></p>
						<span class="bk-sig__cta">למשרות הפתוחות</span>
					</div>
					<?php echo log_logo( [ 'variant' => 'color', 'tagline' => true ] ); // phpcs:ignore WordPress.Security.EscapeOutput ?>
				</div>
			</div>
		</div>
	</figure>
	<?php log_bk_head( '13', 'חתימה למייל', 'נבנתה מהחתימה של היום, עם אותו תוכן. השפה מסדרת אותה: קו אחד, נקודה אחת, שורות קצרות.' ); ?>
	<?php
	log_bk_rules( [
		[ 'אותו תוכן', 'ברכה, שם, תפקיד, כתובת, טלפון, אתר, לוגו וכפתור למשרות. כמו היום, בסדר של השפה.' ],
		[ 'קו ונקודה', 'שם ותפקיד מעל קו דק שנגמר בנקודה כתומה. זה הכתום היחיד בחתימה, חוץ מהלוגו.' ],
		[ 'פרטים', 'כתובת, טלפון ואתר בשתי שורות קצרות. הכתובת והאתר הם קישורים, בלי קו מתחת למילים.' ],
		[ 'משרות', 'כפתור קפסולה באספלט עם טקסט בהיר, במקום הסגול.' ],
		[ 'במייל', 'רוחב 600. הכול טקסט חוץ מהלוגו, כדי שייקרא גם כשתמונות חסומות. Assistant, ואם אין אותו, Arial.' ],
	] );
	?>
<?php log_bk_close(); ?>
