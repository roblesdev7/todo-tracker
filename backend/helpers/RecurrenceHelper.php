<?php
declare(strict_types=1);

class RecurrenceHelper
{
    public static function nextDueDate(array $rule, string $fromDate): ?string
    {
        $from = new DateTimeImmutable($fromDate);
        $interval = max(1, (int) ($rule['interval_value'] ?? 1));

        $next = match ($rule['frequency']) {
            'daily'   => $from->modify("+{$interval} days"),
            'weekly'  => self::nextWeekly($from, $rule, $interval),
            'monthly' => self::nextMonthly($from, $rule, $interval),
            'yearly'  => self::nextYearly($from, $rule, $interval),
            default   => null,
        };

        if (!$next) return null;

        if (!empty($rule['end_date']) && $next->format('Y-m-d') > $rule['end_date']) {
            return null;
        }

        return $next->format('Y-m-d');
    }

    private static function nextWeekly(DateTimeImmutable $from, array $rule, int $interval): DateTimeImmutable
    {
        $days = json_decode($rule['days_of_week'] ?? '[]', true);
        if (!is_array($days) || empty($days)) {
            $days = [(int) $from->format('N')];
        }
        sort($days);

        $currentDow = (int) $from->format('N');
        foreach ($days as $dow) {
            if ($dow > $currentDow) {
                return $from->modify('+' . ($dow - $currentDow) . ' days');
            }
        }
        $first = $days[0];
        $daysUntil = (7 - $currentDow + $first) + 7 * ($interval - 1);
        return $from->modify("+{$daysUntil} days");
    }

    private static function nextMonthly(DateTimeImmutable $from, array $rule, int $interval): DateTimeImmutable
    {
        $day = min(28, max(1, (int) ($rule['day_of_month'] ?? $from->format('j'))));
        $next = $from->modify("first day of +{$interval} month")->setDate(
            (int) $from->modify("first day of +{$interval} month")->format('Y'),
            (int) $from->modify("first day of +{$interval} month")->format('n'),
            $day,
        );
        return $next;
    }

    private static function nextYearly(DateTimeImmutable $from, array $rule, int $interval): DateTimeImmutable
    {
        $month = max(1, min(12, (int) ($rule['month_of_year'] ?? $from->format('n'))));
        $day   = min(28, max(1, (int) ($rule['day_of_month'] ?? $from->format('j'))));
        return $from->setDate((int) $from->format('Y') + $interval, $month, $day);
    }
}
