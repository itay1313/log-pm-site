<?php
/**
 * Chapters 01 to 03: how to use the book, the idea (the junction, the vision, the values) and the tone.
 */

$questions = [
	[ 'מקום או אדם?', 'מקום: רקע אספלט. אדם: רקע נייר וצילום בצבע.' ],
	[ 'מה הדבר האחד?', 'כותרת אחת, קצרה, בלי נקודה בסופה.' ],
	[ 'איזו תבנית?', 'מוצאים בדוגמאות שקף שדומה למה שצריך, ומחליפים את התוכן. לא בונים מאפס.' ],
	[ 'איפה מתחילים?', 'כל טקסט מתחיל בקו הימני, במרחקים שבעמוד הגריד.' ],
	[ 'איזה קו, איזה עיגול?', 'בודקים בעמוד "מתי מה". קו אחד בעובי אחד. מקווקו רק למה שלא קיים בפועל, או לקו ייחוס כמו ממוצע. גבול של תכנית תמיד רציף.' ],
	[ 'מה בודקים לפני ששולחים?', 'מקור לכל מספר, שם ותפקיד לכל אדם, ועוברים על "מה לא עושים".' ],
];

$words = [
	[ 'מתכננים', 'ערים לא נבנות מעצמן.' ],
	[ 'מחברים', 'אנחנו הצומת.' ],
	[ 'מובילים', 'בפרונט. עם גב.' ],
];

$values = [
	[ 'אחריות אישית', 'כל אתגר מקבל כתובת, וכל הצלחה יש לה שם.' ],
	[ 'שותפות מקצועית והדדיות', 'אנחנו פועלים יחד, לא זה לצד זו.' ],
	[ 'מקצועיות', 'מדויקים בפרטים, מצטיינים בתוצאה.' ],
	[ 'חושבים פתרונות', 'כל בעיה היא אתגר בתחפושת.' ],
	[ 'אנושיות (וכלבים)', 'קולגיאליות, גובה עיניים, ומשרד שכיף להיות בו.' ],
];

$writing = [
	[ 'פותחים בחיוב, לא בשלילה', 'כל כותרת נבדקת מול הערך "חושבים פתרונות".' ],
	[ 'כותבים בנקודה', 'את.ה, מנהל.ת, ברוכ.ה הבא.ה: במודעה, בפוסט ובעמוד קריירה. ציטוט של עובד.ת נשאר מילה במילה, ונגמר בנקודה.' ],
	[ 'בלי ניסוחים שמסמנים גיל', 'לא "צוות צעיר", לא "דינמי", לא "בוגרי/ות טריים".' ],
	[ 'בדיקה אחת לפני פרסום', 'האם מתחרה של לוג הייתה יכולה לחתום על המשפט כמעט בלי לשנות מילה? אם כן, חוזרים לדייק אותו.' ],
];
?>
<?php log_bk_open( '01', 'איך משתמשים בספר', 'bk-how' ); ?>
	<?php log_bk_head( '01', 'איך משתמשים בספר', 'שש שאלות, לפי הסדר, לפני שמעצבים שקף, פוסט או עמוד.' ); ?>
	<ol class="bk-how__grid">
		<?php foreach ( $questions as $i => [ $q, $a ] ) : ?>
			<li><span class="bk-num" aria-hidden="true"><?php printf( '%02d', $i + 1 ); ?></span><h3><?php echo esc_html( $q ); ?></h3><p><?php echo esc_html( $a ); ?></p></li>
		<?php endforeach; ?>
	</ol>
<?php log_bk_close(); ?>

<?php log_bk_open( '02', 'אנחנו הצומת', 'bk-junction' ); ?>
	<?php log_bk_head( '02', 'אנחנו הצומת', 'לוג מחברת בין תכנון, אנשים וביצוע. השפה מראה את זה בכל עמוד: קווים דקים שנפגשים, ונקודה כתומה איפה שקורה משהו. שלוש המילים הן גם הסדר של רוב העמודים: מה מתכננים, איך זה מתחבר ומי מוביל.' ); ?>
	<?php // The sheet is the book's model of an axis (12, "ציר זמן"): one line edge to edge, a station every third of it, the same tick on every station, the number over the line and the words under it. The dot stands on the axis, on the station the sentence is about. ?>
	<div class="bk-junction__road">
		<i class="bk-line" aria-hidden="true"></i>
		<ol class="bk-junction__words">
			<?php foreach ( $words as $i => [ $word, $line ] ) : ?>
				<li<?php echo $i === 2 ? ' class="is-key"' : ''; ?>>
					<span class="bk-num" aria-hidden="true"><?php printf( '%02d', $i + 1 ); ?></span>
					<i class="bk-junction__tick" aria-hidden="true"></i>
					<h3><?php echo esc_html( $word ); ?>.</h3>
					<p><?php echo esc_html( $line ); ?></p>
				</li>
			<?php endforeach; ?>
		</ol>
	</div>
<?php log_bk_close(); ?>

<?php log_bk_open( '02', 'החזון והמשימה', 'bk-vision' ); ?>
	<?php log_bk_head( '02', 'החזון והמשימה' ); ?>
	<?php // Two sentences to read, set to be read (Assistant, wide columns), and one line to remember, set as big as the sheet allows. ?>
	<div class="bk-vision__cols">
		<div><p class="bk-kicker bk-kicker--works">החזון שלנו</p><p class="bk-statement">להוביל את התכנון וההתחדשות העירונית בישראל, מהשכונה ועד המדינה כולה.</p></div>
		<div><p class="bk-kicker bk-kicker--works">המשימה שלנו</p><p class="bk-statement">להפוך תכניות על הנייר לשכונות שאנשים גרים בהן, חיים בהן.</p></div>
	</div>
	<div class="bk-vision__lead">
		<i class="bk-line" aria-hidden="true"></i>
		<p class="bk-kicker bk-kicker--works">הרעיון המוביל</p>
		<?php // The sentence runs under the line at its full width: a second column here would break the two columns above (LOG, 14.12.2026). ?>
		<div class="bk-vision__idea">
			<p class="bk-statement bk-statement--big" data-fx-masked="<?php echo esc_url( log_bk_photo_url( 'aerial.jpg' ) ); ?>">בפרונט. עם גב.</p>
			<p class="bk-vision__text">התכנית שניהלתם היא התכנית שתציגו, ומאחוריכם חברה שדורשת רף גבוה ונותנת גיבוי.</p>
		</div>
	</div>
<?php log_bk_close(); ?>

<?php log_bk_open( '02', 'הערכים', 'bk-values' ); ?>
	<?php log_bk_head( '02', 'הערכים', 'ארבעה ערכים כתובים של לוג, וערך חמישי שעלה מהשאלון.' ); ?>
	<?php log_bk_rows( $values ); ?>
<?php log_bk_close(); ?>

<?php log_bk_open( '03', 'הטון שלנו', 'bk-tone' ); ?>
	<?php log_bk_head( '03', 'הטון שלנו', 'מקצועי ובגובה העיניים. מדויק, מכיר את הענף מבפנים. שקוף: אומר גם מה קשה, ולא מוכר גרסה מלוטשת.' ); ?>
	<div class="bk-tone__cols">
		<div>
			<h3>כן</h3>
			<?php log_bk_rules( [ 'בגובה העיניים, בלי גינונים.', 'הומור פנימי של הענף: תב"עות, התנגדויות, ועדות.', 'מדויק במספרים ובמונחים מקצועיים.', 'אומרים גם מה קשה.', 'כלבים, סלט, אור טבעי, אנשים אמיתיים.' ] ); ?>
		</div>
		<div class="bk-tone__no">
			<h3>לא</h3>
			<?php log_bk_rules( [ '"אנחנו משפחה" כהצהרה.', 'ציניות על מוסדות התכנון. אנחנו עובדים איתם.', 'ז\'רגון: מצוינות, סינרגיה, פורצי דרך.', 'הדמיות ומגדלי זכוכית במקום הפרויקטים שלנו.', 'צחוק על דיירים או על מי שגר בבניינים.' ] ); ?>
		</div>
	</div>
<?php log_bk_close(); ?>

<?php log_bk_open( '03', 'איך כותבים', 'bk-writing' ); ?>
	<?php log_bk_head( '03', 'איך כותבים', 'ארבעה כללים לכל טקסט שיוצא בשם לוג.' ); ?>
	<?php log_bk_rows( $writing ); ?>
	<?php // The book's quote style (log_bk_quote): Rubik Light, large, on the sheet's own margins. ?>
	<?php echo log_bk_quote( 'יש כאלה שבונים סוכה בשבוע. אצלנו? כדי להגיע לקורת הגג צריך קודם לכנס לא מעט אנשים לתכנן את זה.', 'ככה זה נשמע', 'מתוך פוסט של לוג בלינקדאין, 24.9.2026', 'bk-quote--writing' ); // phpcs:ignore WordPress.Security.EscapeOutput ?>
<?php log_bk_close(); ?>
