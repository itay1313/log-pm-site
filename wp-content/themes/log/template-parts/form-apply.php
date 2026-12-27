<?php
/**
 * Job application form (spec v6 §14, §20). Lives in a dialog on the job page; $args['job'] = the job's ID.
 * CV: PDF, DOC or DOCX up to 5MB, checked in the browser and again on the server by content.
 */
$job = (int) ( $args['job'] ?? 0 );
$privacy = get_privacy_policy_url();
?>
<form class="form form--apply" data-endpoint="apply" enctype="multipart/form-data" novalidate>
	<?php get_template_part( 'template-parts/form-fields' ); ?>
	<input type="hidden" name="job" value="<?php echo $job; ?>">
	<div class="form__grid">
		<label class="field"><span>שם מלא</span><input type="text" name="name" required autocomplete="name"></label>
		<label class="field"><span>טלפון</span><input type="tel" name="phone" required autocomplete="tel" inputmode="tel"></label>
		<label class="field"><span>מייל</span><input type="email" name="email" required autocomplete="email"></label>
		<label class="field"><span>LinkedIn <small>(לא חובה)</small></span><input type="url" name="linkedin" placeholder="https://linkedin.com/in/"></label>
		<label class="field field--wide"><span>קורות חיים <small>PDF או Word, עד 5MB</small></span><span class="file"><input type="file" name="cv" accept=".pdf,.doc,.docx" required><span class="file__pick" aria-hidden="true">בחירת קובץ</span><span class="file__name" aria-hidden="true" data-empty="עוד לא נבחר קובץ">עוד לא נבחר קובץ</span></span></label>
		<label class="field field--wide"><span>איך שמעתם עלינו? <small>(לא חובה)</small></span><input type="text" name="heard"></label>
	</div>
	<label class="check"><input type="checkbox" name="consent" value="1" required><span>קראתי את <a href="<?php echo esc_url( $privacy ); ?>" target="_blank" rel="noopener">מדיניות הפרטיות</a> ומאשר.ת שימוש בפרטים לצורך הגיוס.</span></label>
	<label class="check"><input type="checkbox" name="keep" value="1"><span>אפשר לשמור את קורות החיים שלי למשרות עתידיות.</span></label>
	<p class="form__error" role="alert" hidden></p>
	<button class="btn btn--primary" type="submit"><span>שליחת מועמדות</span><i class="arrow" aria-hidden="true"></i></button>
	<p class="form__success" hidden></p>
</form>
