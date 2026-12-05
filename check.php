<?php

declare(strict_types=1);

use Studeo\Check\Engine\RuleSet;
use Studeo\Check\Profiles\Cap1Rules;

if (! class_exists(ContentInertiaVueCheckRules::class, false)) {
    final class ContentInertiaVueCheckRules
    {
        public function rules(): RuleSet
        {
            return Cap1Rules::make()->rules();
        }
    }
}

return ContentInertiaVueCheckRules::class;
