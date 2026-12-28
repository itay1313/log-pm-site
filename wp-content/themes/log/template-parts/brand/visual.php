<?php
/**
 * Chapters 09 to 12: grounds, photography, icons and data. The photographs are LOG's own (uploads/log-brand/);
 * the chart and the timeline are drawn live from their numbers.
 */
?>
<?php log_bk_open( '09', 'כהה למקום, בהיר לאדם', 'bk-grounds' ); ?>
	<?php log_bk_head( '09', 'כהה למקום, בהיר לאדם', 'שקיפות לתמונות, רק למקומות.' ); ?>
	<ul class="bk-minis bk-minis--2">
		<li>
			<?php echo log_bk_mini( 'opener', 0.4375, [ 'photo' => 'night-city.jpg', 'kicker' => 'פרק 04', 'title' => 'מספרים בקו ישר', 'sub' => 'נתונים שמראים את התמונה המלאה.', 'label' => 'שקף על רקע כהה' ] ); // phpcs:ignore WordPress.Security.EscapeOutput ?>
			<h3>כהה: אספלט</h3>
			<p>שער, פתיחת פרק, צילומי אוויר ומפה.</p>
			<p><b>עיבוד:</b> צילום מקום, בצבע או בשחור לבן, שיש עליו טקסט מקבל שכבה שקופה שמאפירה אותו, מאפור בהיר עד דיו לפי הצורך. על צילום אנשים לא שמים שכבה.</p>
		</li>
		<li>
			<?php echo log_bk_mini( 'person', 0.4375, [ 'label' => 'שקף על רקע בהיר' ] ); // phpcs:ignore WordPress.Security.EscapeOutput ?>
			<h3>בהיר: נייר</h3>
			<p>אנשים, נתונים ותוכן. צילום אנשים בצבע טבעי.</p>
			<p><b>בכל פורמט:</b> אותו כלל בשקף, בפוסט ובסטורי.</p>
		</li>
	</ul>
<?php log_bk_close(); ?>

<?php log_bk_open( '09', 'עיר בקווים', 'bk-city', 'night' ); ?>
	<?php echo log_city( [ 'seed' => 11, 'cols' => 17, 'rows' => 7, 'scale' => 0.7, 'cx' => 0.47, 'cy' => 0.73, 'fade' => [ 200, 360 ], 'plan' => [ [ 9, 2 ], [ 12, 2 ], [ 12, 5 ], [ 9, 5 ] ], 'ghosts' => true, 'dims' => false, 'area' => false, 'sign' => [ 1, 1 ] ] ); // phpcs:ignore WordPress.Security.EscapeOutput -- built in log_city() ?>
	<?php log_bk_head( '09', 'עיר בקווים', 'כשאין צילום של המקום, מציירים אותו כמו במפה שבאתר: מה שקיים כהה ושקט, ורק מה שמתוכנן בכתום.' ); ?>
	<?php
	log_bk_rules( [
		[ 'קיים', 'נפח כהה ושקט, בלי כתום. רק קצה הגג תופס מעט אור. רחוק מהמרכז הוא נבלע בלילה.' ],
		[ 'מתוכנן', 'זכוכית כתומה, קו על כל קומה, בתוך גבול דק ורציף. על פינה שלו יושב ה־O.' ],
		[ 'איפה', 'רקע לשער, לפתיחת פרק ולמפה. לא מאחורי טקסט רץ.' ],
	], 'bk-rules--3' );
	?>
<?php log_bk_close(); ?>

<?php
// The chapter's moment: the two kinds of photograph on one sheet, joined the way the book joins everything, by one thin
// line. It leaves the place from a ring round the junction and ends at the edge of the person's photograph, never on
// the face. The ring has one place on the sheet, and the aerial is laid so that its roundabout is under it (brand.css).
?>
<?php log_bk_open( '10', 'מלמעלה ובגובה העיניים', 'bk-meet', 'night' ); ?>
	<figure class="bk-meet__place">
		<?php echo log_bk_photo( 'aerial.jpg', 'צילום אוויר של כיכר. עיגול דק מסמן אותה, ומשם קו עובר אל צילום של אדם מצוות לוג.', 'bk-meet__aerial', 'mid' ); // phpcs:ignore WordPress.Security.EscapeOutput ?>
		<span class="bk-meet__ring" aria-hidden="true"></span>
		<i class="bk-meet__line" aria-hidden="true"></i>
		<span class="bk-meet__tag glass glass--dark" aria-hidden="true">מלמעלה: הצומת</span>
	</figure>
	<?php log_bk_head( '10', 'מלמעלה, ובגובה העיניים', 'צילום אוויר מראה את התמונה המלאה. צילום של אדם מראה מי עושה את העבודה. הקו ביניהם נגמר בקצה הצילום, לא על הפנים.' ); ?>
	<figure class="bk-meet__person">
		<?php echo log_bk_photo( 'person-3.jpg', 'מישהו מצוות לוג, במשרד', 'bk-photo--bleed' ); // phpcs:ignore WordPress.Security.EscapeOutput ?>
		<p class="bk-meet__name glass glass--dark" aria-hidden="true"><b>שם פרטי ומשפחה</b><span>תפקיד בלוג</span></p>
	</figure>
<?php log_bk_close(); ?>

<?php log_bk_open( '10', 'שני סוגי צילום', 'bk-photos' ); ?>
	<?php log_bk_head( '10', 'שני סוגי צילום', 'מלמעלה, כדי לראות את התמונה המלאה. ובגובה העיניים, כדי לראות מי עושה את העבודה.' ); ?>
	<div class="bk-photos__cols">
		<div>
			<?php echo log_bk_photo( 'aerial.jpg', 'צילום אוויר של כיכר וכבישים שנפגשים בה' ); // phpcs:ignore WordPress.Security.EscapeOutput ?>
			<h3>צילומי אוויר</h3>
			<?php log_bk_rules( [ 'בצבע או בשחור לבן. צמתים, כבישים ושכונות, עדיף של לוג.', 'טקסט עליהם: שכבה שקופה שמאפירה, מאפור בהיר עד דיו.', 'השכבה רק על מקומות. צילום אנשים בלי שכבה.' ] ); ?>
		</div>
		<div>
			<div class="bk-photos__people">
				<?php
				foreach ( [ 'person-3.jpg', 'person-6.jpg', 'person-5.jpg', 'person-4.jpg' ] as $file ) {
					echo log_bk_photo( $file, 'מישהו מצוות לוג, במשרד' ); // phpcs:ignore WordPress.Security.EscapeOutput
				}
				?>
			</div>
			<h3>אנשים</h3>
			<?php log_bk_rules( [ 'בצבע טבעי, באור יום, במשרד או בשטח.', 'אותו רקע ואותו גובה מצלמה לכל הצוות.', 'קווי עזר רק בשולי התמונה. אף קו לא עובר על פנים.' ] ); ?>
		</div>
	</div>
<?php log_bk_close(); ?>

<?php log_bk_open( '10', 'השפה שלנו על תמונות', 'bk-scrims' ); ?>
	<?php log_bk_head( '10', 'השפה שלנו על תמונות', 'מקום: שכבה שקופה שמאפירה את הצילום. אדם: בלי שכבה, השם על קו מהקצה.' ); ?>
	<div class="bk-scrims__cols">
		<div class="bk-scrims__places">
			<ul>
				<?php foreach ( [ [ 'light', 'שכבה בהירה', 'נייר. טקסט כהה.', 'שכבה אחת', 'שקופה, על כל הצילום. מאחורי טקסט קטן היא כהה יותר.' ], [ 'mid', 'שכבה בינונית', 'אפור. טקסט בהיר. רוב צילומי האוויר.', 'רק כמה שצריך', 'מוסיפים עד שהטקסט נקרא בקלות, ולא יותר.' ], [ 'dark', 'שכבה כהה', 'דיו. טקסט בהיר. צילום בהיר או עמוס.', 'אותה רמה', 'לכל העמודים באותה סדרה.' ] ] as [ $scrim, $name, $text, $rule, $also ] ) : ?>
					<li>
						<div class="bk-scrims__case bk-scrims__case--<?php echo esc_attr( $scrim ); ?>"><?php echo log_bk_photo( 'aerial.jpg', '', 'bk-photo--bleed', $scrim ); // phpcs:ignore WordPress.Security.EscapeOutput ?><b aria-hidden="true">כותרת<span class="bk-dot">.</span></b></div>
						<h3><?php echo esc_html( $name ); ?></h3><p><?php echo esc_html( $text ); ?></p>
						<p class="bk-also"><b><?php echo esc_html( $rule ); ?></b> <?php echo esc_html( $also ); ?></p>
					</li>
				<?php endforeach; ?>
			</ul>
		</div>
		<div class="bk-scrims__person">
			<div class="bk-scrims__portrait">
				<?php echo log_bk_photo( 'person-1.jpg', 'מישהי מצוות לוג, במשרד', 'bk-photo--bleed' ); // phpcs:ignore WordPress.Security.EscapeOutput ?>
				<p class="m-name"><b>שם פרטי ומשפחה</b><span>תפקיד בלוג</span><?php echo log_line( 'dot' ); // phpcs:ignore WordPress.Security.EscapeOutput ?></p>
			</div>
			<h3>אדם</h3><p>בלי שכבה. רק הצללה רכה מתחת לשם.</p>
			<p class="bk-also"><b>השם</b> מעל קו שנכנס מהקצה ונגמר בנקודה. לא על הפנים.</p>
		</div>
	</div>
<?php log_bk_close(); ?>

<?php
// The chapter's moment: one icon drawn ten times its size as a planning sheet, on its 48 grid, inside its dashed
// margin, measured like the plan on the map, and keyed like a plan: numbered marks on the drawing, the legend beside
// it. The drawing is in sheet units (580 by 720); the icon's own unit is ten of them, from 60, 150.
$build_keys = [
	[ 130, 220, 'שוליים', 'ריבוע של 48, ושוליים של 4 מכל צד, גם באייקוני הפלטפורמות. דבר לא יוצא מהקו המקווקו.' ],
	[ 165, 505, 'קו', 'קו אחד דק, באותו עובי בכל גודל. קצוות וחיבורים מעוגלים, בלי מילוי.' ],
	[ 240, 450, 'כתום', 'כתום על חלק אחד: החלק שעליו מדברים.' ],
	[ 315, 350, 'מקווקו', 'מה שעוד לא נבנה, כמו המגדל כאן.' ],
	[ 465, 405, 'עיגול', 'עיגול קטן הוא עץ, אדם או נקודה. נבנה מאותו קו.' ],
];
?>
<?php log_bk_open( '11', 'נבנה כמו תכנית', 'bk-build', 'night' ); ?>
	<figure class="bk-build__fig">
		<svg viewBox="0 0 580 720" role="img" aria-label="האייקון תכנון עירוני מצויר בגדול על רשת של 48, עם השוליים במקווקו, מידה של 48 מעליו ומשמאלו, וחמישה מספרים שמסמנים את חלקיו.">
			<g class="bk-build__grid">
				<?php for ( $i = 0; $i <= 12; $i++ ) : ?>
					<path d="M<?php echo 60 + 40 * $i; ?> 150V630M60 <?php echo 150 + 40 * $i; ?>H540"/>
				<?php endfor; ?>
			</g>
			<rect class="bk-build__margin" x="100" y="190" width="400" height="400"/>
			<g class="cty__dim bk-build__dim">
				<path class="cty__dim-line" d="M60 112H540M28 150V630"/>
				<path class="cty__dim-ticks" d="M60 106v12M540 106v12M22 150h12M22 630h12"/>
				<rect class="cty__chip" x="282" y="99" width="36" height="26" rx="13"/><text x="300" y="112">48</text>
				<rect class="cty__chip" x="15" y="377" width="26" height="36" rx="13"/><text x="28" y="395" transform="rotate(-90 28 395)">48</text>
			</g>
			<svg class="bk-build__ico" x="60" y="150" width="480" height="480" viewBox="0 0 48 48"><?php echo log_icons()['urban'][1]; // phpcs:ignore WordPress.Security.EscapeOutput -- fixed markup from log_icons() ?></svg>
			<?php foreach ( $build_keys as $i => [ $x, $y ] ) : ?>
				<g class="bk-build__key"><circle cx="<?php echo (int) $x; ?>" cy="<?php echo (int) $y; ?>" r="13"/><text x="<?php echo (int) $x; ?>" y="<?php echo (int) $y; ?>"><?php echo (int) $i + 1; ?></text></g>
			<?php endforeach; ?>
		</svg>
	</figure>
	<?php log_bk_head( '11', 'נבנה כמו תכנית', 'כל אייקון משורטט על ריבוע של 48, כמו גיליון תכנון: רשת, שוליים ומקרא.' ); ?>
	<ol class="bk-build__legend">
		<?php foreach ( $build_keys as $i => [ , , $name, $text ] ) : ?>
			<li><span class="bk-build__n" aria-hidden="true"><?php echo (int) $i + 1; ?></span><p><b><?php echo esc_html( $name ); ?>.</b> <?php echo esc_html( $text ); ?></p></li>
		<?php endforeach; ?>
	</ol>
<?php log_bk_close(); ?>

<?php log_bk_open( '11', 'שמונה עשר סימנים', 'bk-icons' ); ?>
	<?php log_bk_head( '11', 'שמונה עשר סימנים', 'קו דק, נגיעה אחת של כתום, ומקווקו למה שעוד לא נבנה. לוחצים על אייקון והוא נשמר במחשב כקובץ SVG.' ); ?>
	<?php // The link gets its file from src/brand/main.js, which writes the icon out with the live colours. Without it the icons are just shown. ?>
	<ul class="bk-icons__grid">
		<?php foreach ( log_icons() as $name => [ $label ] ) : ?>
			<li><a data-icon="<?php echo esc_attr( $name ); ?>" download="LOG-icon-<?php echo esc_attr( $name ); ?>.svg" aria-label="<?php echo esc_attr( 'הורדת האייקון "' . $label . '", קובץ SVG' ); ?>"><?php echo log_icon( $name ); // phpcs:ignore WordPress.Security.EscapeOutput -- fixed markup from log_icons() ?><span><?php echo esc_html( $label ); ?></span><i aria-hidden="true">SVG</i></a></li>
		<?php endforeach; ?>
	</ul>
<?php log_bk_close(); ?>

<?php log_bk_open( '12', 'גרף עמודות', 'bk-data' ); ?>
	<?php log_bk_head( '12', 'גרף עמודות', 'הגרף מוכיח את מה שהכותרת אומרת. כתום על התקופה שעליה מדברים, אפור על כל השאר.' ); ?>
	<div class="bk-data__cols">
		<?php echo log_bk_chart(); // phpcs:ignore WordPress.Security.EscapeOutput ?>
		<?php
		log_bk_rules( [
			[ 'כתום בהיר', 'על העמודות של התקופה שלנו. אפור על מה שלפני.' ],
			[ 'ממוצע', 'קו מקווקו לכל רוחב הגרף, עם התווית בתוך המסגרת.' ],
			[ 'ערכים', 'מעל העמודות, בספרות מלאות. הם לא נחתכים בקו.' ],
			[ 'מקור', 'בשורה קטנה מתחת לגרף, תמיד. כולל מה לא נספר.' ],
			[ 'הגדרות הפלטפורמה', 'צפיות, חשיפות ומעורבות כמו שכל פלטפורמה מגדירה אותן.' ],
			[ 'גובה העמודה', 'מתאים בדיוק למספר שכתוב עליה.' ],
		] );
		?>
	</div>
<?php log_bk_close(); ?>

<?php log_bk_open( '12', 'ציר זמן עד הקצה', 'bk-time bk-page--hold' ); ?>
	<?php log_bk_head( '12', 'ציר זמן עד הקצה', 'הקו עובר מקצה לקצה של העמוד. לכל חודש שנתה אחת על הקו, והכול ממורכז עליה.' ); ?>
	<?php echo log_bk_timeline(); // phpcs:ignore WordPress.Security.EscapeOutput ?>
	<?php
	log_bk_rules( [
		'הזמן זורם מימין לשמאל. החודש הראשון בימין.',
		'מעל הקו: כמה מועדים היו. מתחתיו: שם החודש, ומה קרה בו עם תאריך.',
		'הקו אפור, ומחליף לכתום מהחודש שבו אנחנו. שם, ורק שם, הנקודה יושבת על הקו.',
		'מקווקו כשהציר מציג תכנון. ציר של פעילות שבוצעה: רציף.',
	], 'bk-rules--4' );
	?>
<?php log_bk_close(); ?>

<?php log_bk_open( '12', 'תכנית על המפה', 'bk-map', 'night' ); ?>
	<figure class="bk-map__fig">
		<?php
		echo log_city( [ // phpcs:ignore WordPress.Security.EscapeOutput -- built in log_city()
			'w' => 742, 'h' => 720, 'seed' => 23, 'cols' => 13, 'rows' => 11, 'scale' => 0.6, 'theta' => 38, 'cx' => 0.5, 'cy' => 0.53,
			'plan'  => [ [ 3, 3 ], [ 9, 3 ], [ 9, 5 ], [ 10, 5 ], [ 10, 8 ], [ 5, 8 ], [ 5, 7 ], [ 3, 7 ] ], 'ghosts' => true,
			'sign'  => [ 1, 2 ], 'pins' => [ [ 6, 1, 3 ], [ 11, 9.5, 1, 4 ] ],
			'label' => 'מפה מצוירת: עיר בקווים כתומים, ובמרכזה תכנית: בניינים שקופים בכתום על משטח כתום בהיר, בתוך גבול רציף, עם שתי מידות והשטח בדונם.',
		] );
		?>
		<p class="bk-map__grid glass glass--dark" aria-hidden="true"><b>192660 / 704620</b><span>רשת ישראל · קנ״מ 1:6,000</span></p>
		<p class="bk-map__scale glass glass--dark" style="--len: 120" aria-hidden="true"><i></i><span>200 מ'</span></p>
	</figure>
	<?php log_bk_head( '12', 'תכנית על המפה', 'המפה היא הנתון הכי גדול שלנו, והיא מצוירת באותו קו.' ); ?>
	<?php
	log_bk_rules( [
		[ 'קיים ומתוכנן', 'מה שעומד: נפח כהה ושקט, בלי כתום. מה שהתכנית מציעה: זכוכית כתומה עם קו לכל קומה.' ],
		[ 'גבול תכנית', 'קו כתום דק ורציף, "הקו הכחול" של המתכננים בצבע שלנו. ה־O של הפרויקט יושב על פינה שלו. מה שבתוכו עוד לא נבנה.' ],
		[ 'מידות', 'קו בהיר ודק עם קצוות ישרים. האורך והשטח על שבב זכוכית, כדי שייקראו על כל רקע.' ],
		[ 'פרויקט', 'ה־O של לוג, והרבע הכתום הוא השלב. כמה פרויקטים באותו מקום: O אחד, קצת יותר גדול.' ],
		[ 'בשוליים', 'נקודת הציון ברשת ישראל וקנה המידה, כמו בגיליון מדידה.' ],
	] );
	?>
<?php log_bk_close(); ?>
