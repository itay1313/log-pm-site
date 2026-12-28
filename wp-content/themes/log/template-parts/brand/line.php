<?php
/**
 * Chapter 08, the thin line. Every specimen here is the site's own component (inc/lines.php, lines.css), not a
 * picture of one: change the line system and this chapter follows. Measures are read from the live tokens.
 */

// Each kind with the job it does, and one rule in the same column: [specimen markup, name, text, rule, its text].
$lines = [
	[ '<span class="bk-spec bk-spec--axis">' . log_line( 'solid', [ 'draw' => '' ] ) . '<i style="--at:0"></i><i style="--at:.5"></i><i style="--at:1"></i></span>', 'רציף', 'מה שקיים או אושר: מבנה העמוד, צירים, שלב שהסתיים. וגם גבול של תכנית.', 'עד הקצה', 'קו מבני ממשיך עד שולי השקף, לא נעצר באמצע.' ],
	[ '<span class="bk-spec bk-spec--plan">' . log_line( 'solid', [ 'draw' => '' ] ) . log_line( 'dashed', [ 'draw' => '' ] ) . '<small>קיים</small><small>מתוכנן</small></span>', 'מקווקו', 'מה שלא קיים בפועל, או קו ייחוס כמו ממוצע ו"היום". ממשיך קו רציף בדיוק במקום שבו הקיים נגמר.', 'צבעים', 'אספלט, אפור, כתום. לבן על צילום כהה.' ],
	[ '<span class="bk-spec bk-spec--switch">' . log_line( 'switch', [ 'at' => 45, 'draw' => '' ] ) . '<small>על הנייר</small><small>בשטח</small></span>', 'מחליף צבע', 'אפור עד הנקודה שבה אנחנו נכנסים, ומשם כתום. המעבר רך וקצר.', 'פעם אחת', 'בקו, ורק כשיש להחלפה משמעות.' ],
	[ '<span class="bk-spec bk-spec--dot">' . log_line( 'dot', [ 'draw' => '' ] ) . '</span>', 'קו עם נקודה', 'הקו מתחמם לכתום לקראת הסוף ונגמר בנקודה. אף פעם לא בראש חץ: אין חצים בשפה.', 'נקודה', '8 פיקסלים, עגולה ומלאה, כתומה או לבנה. בלי טבעת, ועל הקו, לא לידו.' ],
	[ '<span class="bk-spec bk-spec--cross">' . log_line( 'cross', [ 'at' => 50, 'draw' => '' ] ) . '</span>', 'חוצה, עם נקודה', 'קווים נחתכים ולא מתעגלים. הנקודה יושבת בחיתוך, ובו הקו מתחיל להיות כתום.', 'לא עבה', 'מסגרת נבנית מקווים דקים. חריג: פינה מעוגלת אחת, סביב צילום או כותרת.' ],
];

$circles = [
	[ 'full', '7<small>מועדים</small>', 'מלא', 'מספר שסופרים: כמה מועדים, כמה פרויקטים. המילה בתוך העיגול, מתחת למספר.', 'עובי', 'כעובי הקו, גם כשהעיגול גדול.' ],
	[ 'dashed', '3<small>מתוכננים</small>', 'מקווקו', 'מה שמתוכנן ועוד לא קרה. לא סביב אנשים.', 'תפקיד', 'עיגול אחד לכל דבר: אדם, מספר או שלב. אף פעם לא כקישוט.' ],
	[ 'split', 'person-3.jpg', 'מפוצל', 'מסגרת לאדם: תמונה או מספור בצוות. ארבעה רבעים, כתום ואפור לסירוגין, כמו בלוגו.', 'לא מקננים', 'אין עיגול על עיגול, חוץ מתמונת אדם במסגרת מפוצלת.' ],
	[ 'halves', 'person-6.jpg', 'שני חצאים, בשחור', 'מסגרת לאדם בקו שחור: שני חצאים, חיתוך למעלה ולמטה. בלי צבע.', 'לא עבה', 'אין עיגול עבה, ואין עיגול בגרדיאנט.' ],
];

// When what: [sample markup, name, when, not].
$when = [
	[ log_line( 'solid', [ 'draw' => '' ] ), 'קו רציף', 'מבנה העמוד, צירים, גרפים וגבול של תכנית. כל מה שקיים או קרה. באתר: שלבים שהפרויקט עבר.', 'לא נעצר באמצע. לא עובר על פנים.' ],
	[ log_line( 'dashed', [ 'draw' => '' ] ), 'קו מקווקו', 'תכנון שעוד לא נבנה, או קו ייחוס. באתר: השלבים שעוד לפני הפרויקט.', 'לא גבול של תכנית, לא כקישוט, לא על צילום, לא סביב אנשים.' ],
	[ log_line( 'switch', [ 'at' => 50, 'draw' => '' ] ), 'קו מחליף צבע', 'הרגע שבו תכנית יוצאת מהנייר לשטח. באתר: קו השלבים בעמוד הבית, כתום עד השלב שאליו הגיעה העבודה.', 'פעם אחת בקו, ורק כשיש לזה משמעות.' ],
	[ '<span class="bk-when__axis"><i></i><b></b></span>', 'נקודה על ציר', 'עכשיו: על הקו, בשנתה של החודש או השלב שבו אנחנו. אחת בציר.', 'לא מעל הקו ולא לידו. לא על כל שנתה.' ],
	[ '<span class="bk-when__pin"><b></b><i></i>' . log_bk_quarters( 3 ) . '</span>', 'ה־O על מפה', 'פרויקט: ה־O של לוג, והרבע הכתום הוא השלב שלו. התווית עולה ממנו על גבעול דק.', 'בלי נקודה, בלי טיפת מיקום. תווית בזכוכית, לא בקופסה.' ],
	[ log_circle( 'full', '7', [ 'draw' => '' ] ), 'עיגול מלא', 'מספר שסופרים, והמילה שלו בתוכו.', 'לא סביב תמונה. לא עיגול בתוך עיגול.' ],
	[ log_bk_person( 'person-3.jpg' ), 'עיגול מפוצל', 'אדם: מסגרת לתמונה, או מספור בעמוד הצוות.', 'בלי תג מספר על התמונה. בלי עיגול נוסף סביבו.' ],
	[ log_bk_quarters( 2 ), 'רבעי ה־O', 'שלב, פרק, איפה אנחנו (05, "ה־O ככלי"). רבע כתום אחד.', 'לא הלוגו עצמו: הלוגו רק בשער, בסגירה ובפוטר.' ],
];
?>
<?php log_bk_open( '08', 'קו אחד, באותו עובי', 'bk-lines' ); ?>
	<?php log_bk_head( '08', 'קו אחד, באותו עובי', 'אותו עובי לכל קו ולכל עיגול: פיקסל אחד בשקף 1280, 1.5 באתר, 2 בפוסט 1080.' ); ?>
	<ul class="bk-lines__kinds">
		<?php foreach ( $lines as [ $spec, $name, $text, $rule, $also ] ) : ?>
			<li>
				<?php echo $spec; // phpcs:ignore WordPress.Security.EscapeOutput -- built and escaped in log_line() ?>
				<h3><?php echo esc_html( $name ); ?></h3>
				<p><?php echo esc_html( $text ); ?></p>
				<p class="bk-also"><b><?php echo esc_html( $rule ); ?></b> <?php echo esc_html( $also ); ?></p>
			</li>
		<?php endforeach; ?>
	</ul>
<?php log_bk_close(); ?>

<?php log_bk_open( '08', 'עיגולים כמו בלוגו', 'bk-circles' ); ?>
	<?php log_bk_head( '08', 'עיגולים כמו בלוגו', 'עיגול הוא קו דק שנסגר: מלא, מקווקו, או מפוצל לארבעה רבעים כמו ה־O של לוג.' ); ?>
	<ul class="bk-circles__kinds">
		<?php foreach ( $circles as [ $kind, $in, $name, $text, $rule, $also ] ) : ?>
			<li>
				<?php echo str_ends_with( $in, '.jpg' ) ? log_bk_person( $in, $kind ) : log_circle( $kind, wp_kses( $in, [ 'small' => [] ] ) ); // phpcs:ignore WordPress.Security.EscapeOutput -- built in log_circle() ?>
				<h3><?php echo esc_html( $name ); ?></h3>
				<p><?php echo esc_html( $text ); ?></p>
				<p class="bk-also"><b><?php echo esc_html( $rule ); ?></b> <?php echo esc_html( $also ); ?></p>
			</li>
		<?php endforeach; ?>
	</ul>
<?php log_bk_close(); ?>

<?php log_bk_open( '08', 'מתי מה', 'bk-when' ); ?>
	<?php log_bk_head( '08', 'מתי מה', 'כל רכיב עושה עבודה אחת. אם אי אפשר להגיד מה הוא מסמן, לא שמים אותו.' ); ?>
	<table class="bk-table bk-when__table">
		<thead><tr><th scope="col">רכיב</th><th scope="col">מתי</th><th scope="col">לא</th></tr></thead>
		<tbody>
			<?php foreach ( $when as [ $sample, $name, $use, $not ] ) : ?>
				<tr>
					<th scope="row"><span class="bk-when__sample"><?php echo $sample; // phpcs:ignore WordPress.Security.EscapeOutput -- component markup ?></span><?php echo esc_html( $name ); ?></th>
					<td data-label="מתי"><?php echo esc_html( $use ); ?></td>
					<td data-label="לא"><?php echo esc_html( $not ); ?></td>
				</tr>
			<?php endforeach; ?>
		</tbody>
	</table>
<?php log_bk_close(); ?>

<?php log_bk_open( '08', 'זכוכית', 'bk-buttons' ); ?>
	<?php log_bk_head( '08', 'זכוכית', 'החומר היחיד בשפה, כמו ב־iOS 26: זכוכית שקופה ולא חלבית. מה שמאחוריה נשאר קריא, רק מתעקם מעט.' ); ?>
	<?php // The site's own buttons (src/styles/buttons.css) and the shared glass (src/styles/glass.css), on the grounds they meet. ?>
	<div class="bk-buttons__stage" aria-hidden="true">
		<div class="bk-buttons__ground bk-buttons__ground--place">
			<?php echo log_bk_photo( 'aerial.jpg', '', 'bk-photo--bleed' ); // phpcs:ignore WordPress.Security.EscapeOutput ?>
			<span class="bk-glass-pin" style="--x: 64%; --y: 34%"><span class="glass glass--dark bk-glass-chip"><b>323</b> דונם</span><i></i><?php echo log_bk_quarters( 3 ); // phpcs:ignore WordPress.Security.EscapeOutput ?></span>
			<span class="glass glass--dark bk-glass-card"><small>אורך התכנית</small><b>710</b><span>מטר</span></span>
			<span class="bk-buttons__pair"><span class="btn btn--primary">בואו נדבר</span><span class="btn">לכל הפרויקטים</span></span>
		</div>
		<div class="bk-buttons__ground bk-buttons__ground--person">
			<?php echo log_bk_photo( 'person-2.jpg', '', 'bk-photo--bleed' ); // phpcs:ignore WordPress.Security.EscapeOutput ?>
			<span class="glass glass--dark bk-glass-tag"><b>שם פרטי ומשפחה</b><span>מנהלת פרויקט</span></span>
		</div>
		<div class="bk-buttons__ground bk-buttons__ground--day">
			<span class="btn btn--primary">לקריירה בלוג</span>
			<span class="btn">לכל הפרויקטים</span>
		</div>
	</div>
	<?php
	log_bk_rules( [
		[ 'על צילום', 'תווית, נתון וכפתורים. זכוכית כהה מעט, כדי שטקסט לבן ייקרא גם מעל גג בהיר. כתום רק למה שמתוכנן.' ],
		[ 'על אדם', 'תג שם, מתחת לפנים. קו אור דק בשפה וצל אחד רך, והאור תמיד מלמעלה.' ],
		[ 'על נייר', 'אותו כפתור, ועומד במקום. האור מצייר אותו. בפעולה הראשית השפה חזקה.' ],
	], 'bk-rules--3' );
	?>
<?php log_bk_close(); ?>
