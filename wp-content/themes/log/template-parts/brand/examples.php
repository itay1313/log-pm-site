<?php
/**
 * Chapter 04, the slides to start from. It comes early, so that every specimen after it is seen as a piece of these.
 * Every example is a live miniature (log_bk_mini), drawn with the real lines, type and photographs.
 */
?>
<?php log_bk_open( '04', 'שער ופתיחה', 'bk-examples' ); ?>
	<?php log_bk_head( '04', 'שער ופתיחה', 'שער ופתיחת חלק על צילום כהה. סיכום וסדר יום על נייר, עם הפוטר.' ); ?>
	<ul class="bk-minis bk-minis--3 bk-minis--tight">
		<li><?php echo log_bk_mini( 'cover', 0.278, [ 'kicker' => 'השפה העיצובית של לוג', 'label' => 'שקף שער' ] ); // phpcs:ignore WordPress.Security.EscapeOutput ?><h3><i>01</i> שער</h3></li>
		<li><?php echo log_bk_mini( 'title', 0.278, [ 'label' => 'שקף סיכום פעילות' ] ); // phpcs:ignore WordPress.Security.EscapeOutput ?><h3><i>02</i> סיכום פעילות</h3></li>
		<li><?php echo log_bk_mini( 'agenda', 0.278, [ 'label' => 'שקף סדר יום' ] ); // phpcs:ignore WordPress.Security.EscapeOutput ?><h3><i>03</i> סדר יום</h3></li>
		<li><?php echo log_bk_mini( 'opener', 0.278, [ 'photo' => 'aerial.jpg', 'kicker' => 'חלק 01', 'title' => 'מה עשינו', 'sub' => 'ארבעה חודשים, 22 מועדים.', 'label' => 'שקף פתיחת חלק על צילום אוויר' ] ); // phpcs:ignore WordPress.Security.EscapeOutput ?><h3><i>04</i> פתיחת חלק: צילום אוויר</h3></li>
		<li><?php echo log_bk_mini( 'opener', 0.278, [ 'photo' => 'team.jpg', 'kicker' => 'חלק 02', 'title' => 'הפנים של לוג', 'sub' => 'מי עושה את העבודה.', 'label' => 'שקף פתיחת חלק אנשים' ] ); // phpcs:ignore WordPress.Security.EscapeOutput ?><h3><i>05</i> פתיחת חלק: אנשים</h3></li>
		<li><?php echo log_bk_mini( 'list', 0.278, [ 'label' => 'שקף סגירה' ] ); // phpcs:ignore WordPress.Security.EscapeOutput ?><h3><i>06</i> סגירה: מה הלאה</h3></li>
	</ul>
<?php log_bk_close(); ?>

<?php log_bk_open( '04', 'אנשים, נתונים ולוח זמנים', 'bk-examples' ); ?>
	<?php log_bk_head( '04', 'אנשים, נתונים ולוח זמנים', 'כתום על מה שנוכחי, אפור על מה שעבר, מקווקו על מה שעוד לא קרה.' ); ?>
	<ul class="bk-minis bk-minis--3 bk-minis--tight">
		<li><?php echo log_bk_mini( 'person', 0.278, [ 'label' => 'שקף אדם ושלוש מילים' ] ); // phpcs:ignore WordPress.Security.EscapeOutput ?><h3><i>07</i> אדם ושלוש מילים</h3></li>
		<li><?php echo log_bk_mini( 'team', 0.278, [ 'label' => 'שקף הצוות' ] ); // phpcs:ignore WordPress.Security.EscapeOutput ?><h3><i>08</i> הצוות</h3></li>
		<li><?php echo log_bk_mini( 'quote', 0.278, [ 'photo' => 'person-7.jpg', 'label' => 'שקף ציטוט' ] ); // phpcs:ignore WordPress.Security.EscapeOutput ?><h3><i>09</i> ציטוט</h3></li>
		<li><?php echo log_bk_mini( 'chart', 0.278, [ 'label' => 'שקף גרף' ] ); // phpcs:ignore WordPress.Security.EscapeOutput ?><h3><i>10</i> גרף</h3></li>
		<li><?php echo log_bk_mini( 'timeline', 0.278, [ 'label' => 'שקף ציר זמן' ] ); // phpcs:ignore WordPress.Security.EscapeOutput ?><h3><i>11</i> ציר זמן</h3></li>
		<li><?php echo log_bk_mini( 'gantt', 0.278, [ 'label' => 'שקף לוח זמנים' ] ); // phpcs:ignore WordPress.Security.EscapeOutput ?><h3><i>12</i> לוח זמנים</h3></li>
	</ul>
<?php log_bk_close(); ?>
