import type Database from 'better-sqlite3';
import type { MuscleGroup, MovementType, ExperienceLevel, ProgramSystemType, ProgramGoalType } from '@/types/ironlog';

export interface SeedExercise {
  name_fa: string;
  name_en: string;
  primary_muscle: MuscleGroup;
  secondary_muscles: string;
  movement_type: MovementType;
  equipment: string;
  difficulty: ExperienceLevel;
  form_tips: string;
  default_rest_sec: number;
}

export const SEED_EXERCISES: SeedExercise[] = [
  // سینه (11)
  {
    name_fa: 'پرس سینه هالتر',
    name_en: 'Barbell Bench Press',
    primary_muscle: 'سینه',
    secondary_muscles: 'سرشانه قدامی، پشت بازو',
    movement_type: 'compound',
    equipment: 'هالتر و نیمکت',
    difficulty: 'intermediate',
    form_tips: 'کتف‌ها را به هم نزدیک و به نیمکت قفل کنید، میله را تا پایین سینه پایین آورده و با کنترل بالا ببرید.',
    default_rest_sec: 150,
  },
  {
    name_fa: 'پرس بالاسینه دمبل',
    name_en: 'Incline Dumbbell Press',
    primary_muscle: 'سینه',
    secondary_muscles: 'سرشانه قدامی، پشت بازو',
    movement_type: 'compound',
    equipment: 'دمبل و نیمکت شیب‌دار',
    difficulty: 'beginner',
    form_tips: 'زاویه نیمکت ۳۰ تا ۴۵ درجه باشد و آرنج‌ها زاویه حدود ۴۵ درجه با بدن داشته باشند.',
    default_rest_sec: 120,
  },
  {
    name_fa: 'پرس بالاسینه هالتر',
    name_en: 'Incline Barbell Bench Press',
    primary_muscle: 'سینه',
    secondary_muscles: 'سرشانه قدامی، پشت بازو',
    movement_type: 'compound',
    equipment: 'هالتر و نیمکت شیب‌دار',
    difficulty: 'intermediate',
    form_tips: 'میله را به بخش بالایی سینه نزدیک کرده و از جهش روی سینه خودداری کنید.',
    default_rest_sec: 120,
  },
  {
    name_fa: 'پرس زیرسینه هالتر',
    name_en: 'Decline Barbell Bench Press',
    primary_muscle: 'سینه',
    secondary_muscles: 'پشت بازو، سرشانه قدامی',
    movement_type: 'compound',
    equipment: 'هالتر و نیمکت زیرسینه',
    difficulty: 'intermediate',
    form_tips: 'پاها را محکم در گیره ثابت کنید و مسیر حرکت را به بخش پایینی سینه هدایت کنید.',
    default_rest_sec: 120,
  },
  {
    name_fa: 'پرس سینه دمبل',
    name_en: 'Dumbbell Bench Press',
    primary_muscle: 'سینه',
    secondary_muscles: 'پشت بازو، سرشانه قدامی',
    movement_type: 'compound',
    equipment: 'دمبل و نیمکت',
    difficulty: 'beginner',
    form_tips: 'دامنه حرکت را کامل اجرا کنید تا کشش عمیق در سینه ایجاد شود.',
    default_rest_sec: 120,
  },
  {
    name_fa: 'قفسه سینه دمبل',
    name_en: 'Dumbbell Chest Fly',
    primary_muscle: 'سینه',
    secondary_muscles: 'سرشانه قدامی',
    movement_type: 'isolation',
    equipment: 'دمبل و نیمکت',
    difficulty: 'beginner',
    form_tips: 'آرنج‌ها را کمی خم نگه دارید و حرکت را از مفصل شانه با کنترل اجرا کنید.',
    default_rest_sec: 75,
  },
  {
    name_fa: 'کراس‌اور سیم‌کش',
    name_en: 'Cable Crossover',
    primary_muscle: 'سینه',
    secondary_muscles: 'سرشانه قدامی',
    movement_type: 'isolation',
    equipment: 'دستگاه سیم‌کش',
    difficulty: 'beginner',
    form_tips: 'در انتهای دامنه دست‌ها را روبه‌روی هم به هم نزدیک کرده و ۱ ثانیه مکث انقباضی داشته باشید.',
    default_rest_sec: 75,
  },
  {
    name_fa: 'پک‌دک (باترفلای دستگاه)',
    name_en: 'Pec Deck Machine Fly',
    primary_muscle: 'سینه',
    secondary_muscles: 'سرشانه قدامی',
    movement_type: 'isolation',
    equipment: 'دستگاه پک‌دک',
    difficulty: 'beginner',
    form_tips: 'شانه‌ها را پایین نگه دارید و با سینه دسته‌ها را به هم برسانید.',
    default_rest_sec: 75,
  },
  {
    name_fa: 'پرس سینه دستگاه',
    name_en: 'Chest Press Machine',
    primary_muscle: 'سینه',
    secondary_muscles: 'پشت بازو، سرشانه قدامی',
    movement_type: 'compound',
    equipment: 'دستگاه پرس سینه',
    difficulty: 'beginner',
    form_tips: 'صندلی را طوری تنظیم کنید که دستگیره‌ها هم‌سطح وسط سینه باشند.',
    default_rest_sec: 90,
  },
  {
    name_fa: 'دیپ پارالل سینه',
    name_en: 'Weighted Chest Dip',
    primary_muscle: 'سینه',
    secondary_muscles: 'پشت بازو، سرشانه قدامی',
    movement_type: 'compound',
    equipment: 'میله پارالل',
    difficulty: 'intermediate',
    form_tips: 'بالاتنه را کمی به جلو متمایل کنید تا فشار بیشتر روی بخش پایینی سینه بیفتد.',
    default_rest_sec: 120,
  },
  {
    name_fa: 'شنا سوئدی',
    name_en: 'Push-Up',
    primary_muscle: 'سینه',
    secondary_muscles: 'پشت بازو، شکم، سرشانه',
    movement_type: 'compound',
    equipment: 'وزن بدن',
    difficulty: 'beginner',
    form_tips: 'بدن را در یک خط صاف نگه دارید و باسن را پایین یا بالا نیندازید.',
    default_rest_sec: 60,
  },

  // پشت (12)
  {
    name_fa: 'ددلیفت کلاسیک',
    name_en: 'Conventional Deadlift',
    primary_muscle: 'پشت',
    secondary_muscles: 'همسترینگ، باسن، ساعد، کر',
    movement_type: 'compound',
    equipment: 'هالتر',
    difficulty: 'advanced',
    form_tips: 'ستون فقرات را کاملاً خنثی نگه دارید، میله را نزدیک ساق پا بالا بکشید و با هل دادن زمین بلند شوید.',
    default_rest_sec: 180,
  },
  {
    name_fa: 'بارفیکس دست باز',
    name_en: 'Wide-Grip Pull-Up',
    primary_muscle: 'پشت',
    secondary_muscles: 'جلو بازو، ساعد، سرشانه خلفی',
    movement_type: 'compound',
    equipment: 'میله بارفیکس',
    difficulty: 'intermediate',
    form_tips: 'با پایین کشیدن کتف‌ها حرکت را آغاز کنید و سینه را به سمت میله بالا بکشید.',
    default_rest_sec: 120,
  },
  {
    name_fa: 'زیربغل لت سیم‌کش دست باز',
    name_en: 'Lat Pulldown',
    primary_muscle: 'پشت',
    secondary_muscles: 'جلو بازو، سرشانه خلفی',
    movement_type: 'compound',
    equipment: 'دستگاه لت سیم‌کش',
    difficulty: 'beginner',
    form_tips: 'از تاب دادن کمر خودداری کنید و میله را تا بالای سینه پایین بکشید.',
    default_rest_sec: 90,
  },
  {
    name_fa: 'زیربغل هالتر خم',
    name_en: 'Barbell Bent-Over Row',
    primary_muscle: 'پشت',
    secondary_muscles: 'جلو بازو، فیله کمر، سرشانه خلفی',
    movement_type: 'compound',
    equipment: 'هالتر',
    difficulty: 'intermediate',
    form_tips: 'تنه را در زاویه حدود ۴۵ درجه ثابت نگه دارید و هالتر را به سمت ناف بکشید.',
    default_rest_sec: 120,
  },
  {
    name_fa: 'زیربغل دمبل تک‌دست',
    name_en: 'One-Arm Dumbbell Row',
    primary_muscle: 'پشت',
    secondary_muscles: 'جلو بازو، ساعد',
    movement_type: 'compound',
    equipment: 'دمبل و نیمکت',
    difficulty: 'beginner',
    form_tips: 'دمبل را در مسیر قوسی به سمت لگن بکشید و کمر را صاف نگه دارید.',
    default_rest_sec: 90,
  },
  {
    name_fa: 'قایقی نشسته سیم‌کش',
    name_en: 'Seated Cable Row',
    primary_muscle: 'پشت',
    secondary_muscles: 'جلو بازو، ذوزنقه',
    movement_type: 'compound',
    equipment: 'دستگاه سیم‌کش قایقی',
    difficulty: 'beginner',
    form_tips: 'سینه را صاف نگه دارید و در انتهای کشش کتف‌ها را به هم بفشارید.',
    default_rest_sec: 90,
  },
  {
    name_fa: 'تی‌بار رو',
    name_en: 'T-Bar Row',
    primary_muscle: 'پشت',
    secondary_muscles: 'جلو بازو، فیله کمر',
    movement_type: 'compound',
    equipment: 'دستگاه تی‌بار / هالتر',
    difficulty: 'intermediate',
    form_tips: 'کمر را قوس ندهید و وزنه را با قدرت عضلات میانی پشت بالا بکشید.',
    default_rest_sec: 120,
  },
  {
    name_fa: 'لت دست‌جمع مچ برعکس',
    name_en: 'Close-Grip Reverse Lat Pulldown',
    primary_muscle: 'پشت',
    secondary_muscles: 'جلو بازو',
    movement_type: 'compound',
    equipment: 'دستگاه لت سیم‌کش',
    difficulty: 'beginner',
    form_tips: 'آرنج‌ها را نزدیک پهلو به سمت پایین هدایت کنید تا لت پایینی درگیر شود.',
    default_rest_sec: 90,
  },
  {
    name_fa: 'پول‌اور سیم‌کش دست صاف',
    name_en: 'Straight-Arm Cable Pulldown',
    primary_muscle: 'پشت',
    secondary_muscles: 'پشت بازو، شکم',
    movement_type: 'isolation',
    equipment: 'دستگاه سیم‌کش',
    difficulty: 'beginner',
    form_tips: 'دست‌ها تقریباً صاف بمانند و میله را با فشار لت تا ران پایین بیاورید.',
    default_rest_sec: 75,
  },
  {
    name_fa: 'پشت بازو و پشت با دستگاه رو',
    name_en: 'Chest-Supported Machine Row',
    primary_muscle: 'پشت',
    secondary_muscles: 'جلو بازو، ذوزنقه',
    movement_type: 'compound',
    equipment: 'دستگاه رو سینه تکیه',
    difficulty: 'beginner',
    form_tips: 'سینه را کاملاً به پد تکیه دهید تا فشار از کمر برداشته شود.',
    default_rest_sec: 90,
  },
  {
    name_fa: 'شراگز هالتر',
    name_en: 'Barbell Shrug',
    primary_muscle: 'پشت',
    secondary_muscles: 'ساعد، گردن',
    movement_type: 'isolation',
    equipment: 'هالتر',
    difficulty: 'beginner',
    form_tips: 'شانه‌ها را مستقیم به سمت گوش بالا بکشید و بدون چرخاندن کتف ۱ ثانیه مکث کنید.',
    default_rest_sec: 75,
  },
  {
    name_fa: 'فیله کمر (هایپراکستنشن)',
    name_en: 'Back Hyperextension',
    primary_muscle: 'پشت',
    secondary_muscles: 'همسترینگ، باسن',
    movement_type: 'isolation',
    equipment: 'نیمکت فیله کمر',
    difficulty: 'beginner',
    form_tips: 'تنه را فقط تا هم‌راستایی با پاها بالا بیاورید و از قوس بیش‌ازحد کمر بپرهیزید.',
    default_rest_sec: 75,
  },

  // سرشانه (10)
  {
    name_fa: 'پرس سرشانه هالتر ایستاده (اورهد پرس)',
    name_en: 'Overhead Barbell Press',
    primary_muscle: 'سرشانه',
    secondary_muscles: 'پشت بازو، بخش بالایی سینه، کر',
    movement_type: 'compound',
    equipment: 'هالتر',
    difficulty: 'intermediate',
    form_tips: 'شکم و باسن را منقبض کنید تا کمر قوس برندارد و میله را مستقیم بالای سر قفل کنید.',
    default_rest_sec: 150,
  },
  {
    name_fa: 'پرس سرشانه دمبل نشسته',
    name_en: 'Seated Dumbbell Shoulder Press',
    primary_muscle: 'سرشانه',
    secondary_muscles: 'پشت بازو',
    movement_type: 'compound',
    equipment: 'دمبل و نیمکت',
    difficulty: 'beginner',
    form_tips: 'آرنج‌ها کمی جلوتر از خط شانه باشند و دمبل‌ها را در بالا به هم نکوبید.',
    default_rest_sec: 120,
  },
  {
    name_fa: 'پرس آرنولد دمبل',
    name_en: 'Arnold Dumbbell Press',
    primary_muscle: 'سرشانه',
    secondary_muscles: 'پشت بازو',
    movement_type: 'compound',
    equipment: 'دمبل و نیمکت',
    difficulty: 'intermediate',
    form_tips: 'با چرخش کنترل‌شده مچ هنگام بالا بردن، هر سه سر دلتوئید را درگیر کنید.',
    default_rest_sec: 90,
  },
  {
    name_fa: 'نشر جانب دمبل',
    name_en: 'Dumbbell Lateral Raise',
    primary_muscle: 'سرشانه',
    secondary_muscles: 'ذوزنقه',
    movement_type: 'isolation',
    equipment: 'دمبل',
    difficulty: 'beginner',
    form_tips: 'دمبل‌ها را از کنار تا هم‌سطح شانه بالا بیاورید و با آرنج هدایت کنید.',
    default_rest_sec: 60,
  },
  {
    name_fa: 'نشر جانب سیم‌کش تک‌دست',
    name_en: 'Cable Lateral Raise',
    primary_muscle: 'سرشانه',
    secondary_muscles: 'ذوزنقه',
    movement_type: 'isolation',
    equipment: 'دستگاه سیم‌کش',
    difficulty: 'beginner',
    form_tips: 'تنش ثابت سیم‌کش در ابتدای دامنه برای رشد سرشانه میانی عالی است.',
    default_rest_sec: 60,
  },
  {
    name_fa: 'نشر خم دمبل (دلتوئید خلفی)',
    name_en: 'Rear Delt Dumbbell Fly',
    primary_muscle: 'سرشانه',
    secondary_muscles: 'پشت میانی',
    movement_type: 'isolation',
    equipment: 'دمبل',
    difficulty: 'beginner',
    form_tips: 'بالاتنه را تقریباً افقی خم کنید و دست‌ها را به طرفین باز کنید بدون تاب دادن کمر.',
    default_rest_sec: 60,
  },
  {
    name_fa: 'فیس‌پول سیم‌کش با طناب',
    name_en: 'Rope Face Pull',
    primary_muscle: 'سرشانه',
    secondary_muscles: 'ذوزنقه، چرخاننده‌های شانه',
    movement_type: 'isolation',
    equipment: 'دستگاه سیم‌کش و طناب',
    difficulty: 'beginner',
    form_tips: 'طناب را به سمت پیشانی بکشید و در انتها ساعدها را به بیرون بچرخانید.',
    default_rest_sec: 60,
  },
  {
    name_fa: 'نشر از جلو دمبل',
    name_en: 'Dumbbell Front Raise',
    primary_muscle: 'سرشانه',
    secondary_muscles: 'بالاسینه',
    movement_type: 'isolation',
    equipment: 'دمبل',
    difficulty: 'beginner',
    form_tips: 'بدون پرتاب کردن وزنه با کمر، دمبل را تا هم‌سطح چشم بالا بیاورید.',
    default_rest_sec: 60,
  },
  {
    name_fa: 'کول هالتر دست متوسط',
    name_en: 'Barbell Upright Row',
    primary_muscle: 'سرشانه',
    secondary_muscles: 'ذوزنقه، جلو بازو',
    movement_type: 'compound',
    equipment: 'هالتر',
    difficulty: 'intermediate',
    form_tips: 'میله را نزدیک بدن تا زیر چانه بالا بکشید و آرنج‌ها بالاتر از مچ قرار بگیرند.',
    default_rest_sec: 90,
  },
  {
    name_fa: 'پک‌دک معکوس (سرشانه خلفی دستگاه)',
    name_en: 'Reverse Pec Deck Fly',
    primary_muscle: 'سرشانه',
    secondary_muscles: 'پشت میانی',
    movement_type: 'isolation',
    equipment: 'دستگاه پک‌دک',
    difficulty: 'beginner',
    form_tips: 'شانه‌ها را پایین نگه دارید و دسته‌ها را در قوس عریض به عقب ببرید.',
    default_rest_sec: 60,
  },

  // جلو بازو (8)
  {
    name_fa: 'جلو بازو هالتر ایستاده',
    name_en: 'Standing Barbell Curl',
    primary_muscle: 'جلو بازو',
    secondary_muscles: 'ساعد',
    movement_type: 'isolation',
    equipment: 'هالتر صاف / EZ',
    difficulty: 'beginner',
    form_tips: 'آرنج‌ها را در کنار پهلو ثابت نگه دارید و از تاب دادن کمر خودداری کنید.',
    default_rest_sec: 75,
  },
  {
    name_fa: 'جلو بازو دمبل متناوب',
    name_en: 'Alternating Dumbbell Curl',
    primary_muscle: 'جلو بازو',
    secondary_muscles: 'ساعد',
    movement_type: 'isolation',
    equipment: 'دمبل',
    difficulty: 'beginner',
    form_tips: 'هنگام بالا آوردن دمبل، مچ را به سمت بیرون بچرخانید تا انقباض کامل شود.',
    default_rest_sec: 75,
  },
  {
    name_fa: 'جلو بازو چکشی دمبل',
    name_en: 'Hammer Curl',
    primary_muscle: 'جلو بازو',
    secondary_muscles: 'براکیالیس، ساعد',
    movement_type: 'isolation',
    equipment: 'دمبل',
    difficulty: 'beginner',
    form_tips: 'کف دست‌ها رو به هم باشد و حرکت را با کنترل بالا و پایین ببرید.',
    default_rest_sec: 75,
  },
  {
    name_fa: 'جلو بازو لاری (اسکات)',
    name_en: 'Preacher Curl',
    primary_muscle: 'جلو بازو',
    secondary_muscles: 'ساعد',
    movement_type: 'isolation',
    equipment: 'نیمکت لاری و هالتر EZ',
    difficulty: 'beginner',
    form_tips: 'پشت بازو را کامل روی پد بخوابانید و در پایین دامنه آرنج را قفل ناگهانی نکنید.',
    default_rest_sec: 75,
  },
  {
    name_fa: 'جلو بازو دمبل روی نیمکت شیب‌دار',
    name_en: 'Incline Dumbbell Curl',
    primary_muscle: 'جلو بازو',
    secondary_muscles: 'ساعد',
    movement_type: 'isolation',
    equipment: 'دمبل و نیمکت شیب‌دار',
    difficulty: 'intermediate',
    form_tips: 'شانه‌ها را به نیمکت بچسبانید تا کشش حداکثری در سر دراز جلو بازو ایجاد شود.',
    default_rest_sec: 75,
  },
  {
    name_fa: 'جلو بازو سیم‌کش ایستاده',
    name_en: 'Cable Biceps Curl',
    primary_muscle: 'جلو بازو',
    secondary_muscles: 'ساعد',
    movement_type: 'isolation',
    equipment: 'دستگاه سیم‌کش',
    difficulty: 'beginner',
    form_tips: 'کشش مداوم کابل در کل دامنه باعث پمپ خون عالی در عضله می‌شود.',
    default_rest_sec: 60,
  },
  {
    name_fa: 'جلو بازو تمرکزی تک‌دست',
    name_en: 'Concentration Curl',
    primary_muscle: 'جلو بازو',
    secondary_muscles: 'ساعد',
    movement_type: 'isolation',
    equipment: 'دمبل',
    difficulty: 'beginner',
    form_tips: 'پشت بازو را به داخل ران تکیه دهید و تمرکز را روی پیک جلو بازو بگذارید.',
    default_rest_sec: 60,
  },
  {
    name_fa: 'جلو بازو فیگوری (کراس سیم‌کش)',
    name_en: 'High Pulley Cable Curl',
    primary_muscle: 'جلو بازو',
    secondary_muscles: 'ساعد',
    movement_type: 'isolation',
    equipment: 'دستگاه سیم‌کش',
    difficulty: 'intermediate',
    form_tips: 'بازوها را هم‌سطح شانه ثابت نگه دارید و دستگیره‌ها را به سمت سر خم کنید.',
    default_rest_sec: 60,
  },

  // پشت بازو (8)
  {
    name_fa: 'پشت بازو سیم‌کش طنابی',
    name_en: 'Rope Triceps Pushdown',
    primary_muscle: 'پشت بازو',
    secondary_muscles: 'ساعد',
    movement_type: 'isolation',
    equipment: 'دستگاه سیم‌کش و طناب',
    difficulty: 'beginner',
    form_tips: 'آرنج‌ها را کنار پهلو قفل کنید و در پایین دامنه دو سر طناب را از هم باز کنید.',
    default_rest_sec: 75,
  },
  {
    name_fa: 'پشت بازو هالتر خوابیده (اسکال کراشر)',
    name_en: 'Skull Crusher (EZ-Bar)',
    primary_muscle: 'پشت بازو',
    secondary_muscles: 'ساعد',
    movement_type: 'isolation',
    equipment: 'هالتر EZ و نیمکت',
    difficulty: 'intermediate',
    form_tips: 'میله را با کنترل تا بالای پیشانی پایین آورده و با انقباض پشت بازو بالا ببرید.',
    default_rest_sec: 90,
  },
  {
    name_fa: 'پرس سینه دست‌جمع هالتر',
    name_en: 'Close-Grip Bench Press',
    primary_muscle: 'پشت بازو',
    secondary_muscles: 'سینه، سرشانه قدامی',
    movement_type: 'compound',
    equipment: 'هالتر و نیمکت',
    difficulty: 'intermediate',
    form_tips: 'فاصله دست‌ها به اندازه عرض شانه باشد و آرنج‌ها نزدیک تنه حرکت کنند.',
    default_rest_sec: 120,
  },
  {
    name_fa: 'پشت بازو دمبل بالای سر نشسته',
    name_en: 'Overhead Dumbbell Triceps Extension',
    primary_muscle: 'پشت بازو',
    secondary_muscles: 'شکم',
    movement_type: 'isolation',
    equipment: 'دمبل',
    difficulty: 'beginner',
    form_tips: 'آرنج‌ها را رو به سقف نگه دارید تا سر دراز پشت بازو کشش کامل بگیرد.',
    default_rest_sec: 75,
  },
  {
    name_fa: 'پشت بازو سیم‌کش میله صاف',
    name_en: 'Straight-Bar Triceps Pushdown',
    primary_muscle: 'پشت بازو',
    secondary_muscles: 'ساعد',
    movement_type: 'isolation',
    equipment: 'دستگاه سیم‌کش',
    difficulty: 'beginner',
    form_tips: 'مچ دست را صاف نگه دارید و بالاتنه را جلو نیندازید.',
    default_rest_sec: 75,
  },
  {
    name_fa: 'دیپ پارالل پشت بازو',
    name_en: 'Triceps Parallel Dip',
    primary_muscle: 'پشت بازو',
    secondary_muscles: 'سینه، سرشانه قدامی',
    movement_type: 'compound',
    equipment: 'میله پارالل',
    difficulty: 'intermediate',
    form_tips: 'بدن را تا حد امکان عمودی نگه دارید تا فشار روی پشت بازو متمرکز شود.',
    default_rest_sec: 90,
  },
  {
    name_fa: 'پشت بازو کیک‌بک دمبل',
    name_en: 'Dumbbell Triceps Kickback',
    primary_muscle: 'پشت بازو',
    secondary_muscles: 'سرشانه خلفی',
    movement_type: 'isolation',
    equipment: 'دمبل',
    difficulty: 'beginner',
    form_tips: 'بازو را موازی با زمین ثابت کنید و فقط ساعد را به عقب باز کنید.',
    default_rest_sec: 60,
  },
  {
    name_fa: 'پشت بازو سیم‌کش بالای سر طنابی',
    name_en: 'Overhead Cable Rope Extension',
    primary_muscle: 'پشت بازو',
    secondary_muscles: 'کر',
    movement_type: 'isolation',
    equipment: 'دستگاه سیم‌کش و طناب',
    difficulty: 'beginner',
    form_tips: 'یک قدم جلوتر بایستید و بازوها را کشیده به سمت جلو-بالا باز کنید.',
    default_rest_sec: 75,
  },

  // پا / چهارسر (11)
  {
    name_fa: 'اسکات هالتر پشت',
    name_en: 'Barbell Back Squat',
    primary_muscle: 'پا',
    secondary_muscles: 'باسن، همسترینگ، فیله کمر، کر',
    movement_type: 'compound',
    equipment: 'هالتر و رک اسکات',
    difficulty: 'intermediate',
    form_tips: 'نفس عمیق شکمی بگیرید، زانوها را هم‌راستای پنجه باز کنید و تا موازی شدن ران پایین بروید.',
    default_rest_sec: 180,
  },
  {
    name_fa: 'پرس پا دستگاه',
    name_en: 'Leg Press Machine',
    primary_muscle: 'پا',
    secondary_muscles: 'باسن، همسترینگ',
    movement_type: 'compound',
    equipment: 'دستگاه پرس پا',
    difficulty: 'beginner',
    form_tips: 'گودی کمر را از صندلی جدا نکنید و در بالای حرکت زانو را کامل قفل نکنید.',
    default_rest_sec: 120,
  },
  {
    name_fa: 'جلو پا دستگاه',
    name_en: 'Leg Extension',
    primary_muscle: 'پا',
    secondary_muscles: 'ندارد',
    movement_type: 'isolation',
    equipment: 'دستگاه جلو پا',
    difficulty: 'beginner',
    form_tips: 'پد را روی مچ پا تنظیم کنید و در بالای حرکت ۱ ثانیه انقباض کامل بدهید.',
    default_rest_sec: 75,
  },
  {
    name_fa: 'اسکات هالتر جلو (فرانت اسکات)',
    name_en: 'Barbell Front Squat',
    primary_muscle: 'پا',
    secondary_muscles: 'کر، بالای پشت، باسن',
    movement_type: 'compound',
    equipment: 'هالتر و رک',
    difficulty: 'advanced',
    form_tips: 'آرنج‌ها را بالا نگه دارید و تنه را تا حد ممکن عمودی حفظ کنید.',
    default_rest_sec: 150,
  },
  {
    name_fa: 'هاک اسکات دستگاه',
    name_en: 'Hack Squat Machine',
    primary_muscle: 'پا',
    secondary_muscles: 'باسن',
    movement_type: 'compound',
    equipment: 'دستگاه هاک اسکات',
    difficulty: 'intermediate',
    form_tips: 'کمر را به پشتی بچسبانید و پاها را کمی پایین‌تر روی صفحه قرار دهید.',
    default_rest_sec: 120,
  },
  {
    name_fa: 'اسکات بلغاری دمبل',
    name_en: 'Bulgarian Split Squat',
    primary_muscle: 'پا',
    secondary_muscles: 'باسن، همسترینگ',
    movement_type: 'compound',
    equipment: 'دمبل و نیمکت',
    difficulty: 'intermediate',
    form_tips: 'روی پای جلو فشار بیاورید و زانوی عقب را کنترل‌شده به سمت زمین پایین ببرید.',
    default_rest_sec: 90,
  },
  {
    name_fa: 'لانگز راه رفتنی دمبل',
    name_en: 'Walking Dumbbell Lunge',
    primary_muscle: 'پا',
    secondary_muscles: 'باسن، همسترینگ، ساق',
    movement_type: 'compound',
    equipment: 'دمبل',
    difficulty: 'beginner',
    form_tips: 'گام‌های متوسط و متعادل بردارید و تنه را صاف نگه دارید.',
    default_rest_sec: 90,
  },
  {
    name_fa: 'گابلت اسکات دمبل',
    name_en: 'Goblet Squat',
    primary_muscle: 'پا',
    secondary_muscles: 'باسن، کر',
    movement_type: 'compound',
    equipment: 'دمبل / کتل‌بل',
    difficulty: 'beginner',
    form_tips: 'دمبل را چسبیده به سینه نگه دارید و آرنج‌ها را داخل زانوها پایین ببرید.',
    default_rest_sec: 90,
  },
  {
    name_fa: 'اسکات اسمیت',
    name_en: 'Smith Machine Squat',
    primary_muscle: 'پا',
    secondary_muscles: 'باسن، همسترینگ',
    movement_type: 'compound',
    equipment: 'دستگاه اسمیت',
    difficulty: 'beginner',
    form_tips: 'پاها را کمی جلوتر از خط میله بگذارید و حرکت را آرام اجرا کنید.',
    default_rest_sec: 120,
  },
  {
    name_fa: 'استپ‌آپ با دمبل',
    name_en: 'Dumbbell Step-Up',
    primary_muscle: 'پا',
    secondary_muscles: 'باسن',
    movement_type: 'compound',
    equipment: 'دمبل و استپ/باکس',
    difficulty: 'beginner',
    form_tips: 'با پاشنه پای بالا بدن را بالا بکشید و با پای پایین پرش نکنید.',
    default_rest_sec: 75,
  },
  {
    name_fa: 'اداکتور (داخل ران دستگاه)',
    name_en: 'Hip Adduction Machine',
    primary_muscle: 'پا',
    secondary_muscles: 'باسن',
    movement_type: 'isolation',
    equipment: 'دستگاه داخل ران',
    difficulty: 'beginner',
    form_tips: 'با کنترل ران‌ها را به هم نزدیک کرده و با تمرکز باز کنید.',
    default_rest_sec: 60,
  },

  // همسترینگ (7)
  {
    name_fa: 'ددلیفت رومانیایی هالتر',
    name_en: 'Romanian Deadlift (RDL)',
    primary_muscle: 'همسترینگ',
    secondary_muscles: 'باسن، فیله کمر، ساعد',
    movement_type: 'compound',
    equipment: 'هالتر',
    difficulty: 'intermediate',
    form_tips: 'لگن را به عقب هل دهید، زانوها کمی خم باشند و میله را چسبیده به پا پایین ببرید.',
    default_rest_sec: 150,
  },
  {
    name_fa: 'ددلیفت رومانیایی دمبل',
    name_en: 'Dumbbell Romanian Deadlift',
    primary_muscle: 'همسترینگ',
    secondary_muscles: 'باسن، فیله کمر',
    movement_type: 'compound',
    equipment: 'دمبل',
    difficulty: 'beginner',
    form_tips: 'تا جایی که انعطاف همسترینگ اجازه می‌دهد پایین بروید و کمر را صاف نگه دارید.',
    default_rest_sec: 120,
  },
  {
    name_fa: 'پشت پا دستگاه خوابیده',
    name_en: 'Lying Leg Curl',
    primary_muscle: 'همسترینگ',
    secondary_muscles: 'ساق',
    movement_type: 'isolation',
    equipment: 'دستگاه پشت پا خوابیده',
    difficulty: 'beginner',
    form_tips: 'لگن را به نیمکت بچسبانید و هنگام خم کردن زانو کمر را بلند نکنید.',
    default_rest_sec: 75,
  },
  {
    name_fa: 'پشت پا دستگاه نشسته',
    name_en: 'Seated Leg Curl',
    primary_muscle: 'همسترینگ',
    secondary_muscles: 'ساق',
    movement_type: 'isolation',
    equipment: 'دستگاه پشت پا نشسته',
    difficulty: 'beginner',
    form_tips: 'پد بالایی ران را محکم قفل کنید تا درگیری همسترینگ به حداکثر برسد.',
    default_rest_sec: 75,
  },
  {
    name_fa: 'هیپ تراست هالتر',
    name_en: 'Barbell Hip Thrust',
    primary_muscle: 'همسترینگ',
    secondary_muscles: 'باسن، چهارسر',
    movement_type: 'compound',
    equipment: 'هالتر و نیمکت',
    difficulty: 'intermediate',
    form_tips: 'چانه را به سینه نزدیک نگه دارید و در بالا باسن را ۱ ثانیه محکم منقبض کنید.',
    default_rest_sec: 120,
  },
  {
    name_fa: 'گودمورنینگ هالتر',
    name_en: 'Barbell Good Morning',
    primary_muscle: 'همسترینگ',
    secondary_muscles: 'فیله کمر، باسن',
    movement_type: 'compound',
    equipment: 'هالتر',
    difficulty: 'advanced',
    form_tips: 'وزنه سبک‌تر انتخاب کنید و حرکت را صرفاً با لولای لگن اجرا کنید.',
    default_rest_sec: 120,
  },
  {
    name_fa: 'نوردیک همسترینگ کرل',
    name_en: 'Nordic Hamstring Curl',
    primary_muscle: 'همسترینگ',
    secondary_muscles: 'باسن، ساق',
    movement_type: 'isolation',
    equipment: 'وزن بدن',
    difficulty: 'advanced',
    form_tips: 'فرود بدن به جلو را تا حد توان با کنترل اکسنتریک انجام دهید.',
    default_rest_sec: 90,
  },

  // ساق (4)
  {
    name_fa: 'ساق پا ایستاده دستگاه',
    name_en: 'Standing Calf Raise',
    primary_muscle: 'ساق',
    secondary_muscles: 'ندارد',
    movement_type: 'isolation',
    equipment: 'دستگاه ساق ایستاده',
    difficulty: 'beginner',
    form_tips: 'در پایین دامنه ۲ ثانیه کشش کامل و در بالا ۱ ثانیه مکث انقباضی داشته باشید.',
    default_rest_sec: 60,
  },
  {
    name_fa: 'ساق پا نشسته دستگاه',
    name_en: 'Seated Calf Raise',
    primary_muscle: 'ساق',
    secondary_muscles: 'ندارد',
    movement_type: 'isolation',
    equipment: 'دستگاه ساق نشسته',
    difficulty: 'beginner',
    form_tips: 'این حرکت به طور ویژه عضله نعلی (سولئوس) ساق را هدف می‌گیرد.',
    default_rest_sec: 60,
  },
  {
    name_fa: 'ساق پا روی دستگاه پرس پا',
    name_en: 'Leg Press Calf Raise',
    primary_muscle: 'ساق',
    secondary_muscles: 'ندارد',
    movement_type: 'isolation',
    equipment: 'دستگاه پرس پا',
    difficulty: 'beginner',
    form_tips: 'نوک پنجه را روی لبه پایینی صفحه بگذارید و زانوها را تقریباً صاف نگه دارید.',
    default_rest_sec: 60,
  },
  {
    name_fa: 'ساق پا تک‌دست با دمبل',
    name_en: 'Single-Leg Dumbbell Calf Raise',
    primary_muscle: 'ساق',
    secondary_muscles: 'ندارد',
    movement_type: 'isolation',
    equipment: 'دمبل و استپ',
    difficulty: 'beginner',
    form_tips: 'با دست آزاد تکیه‌گاه بگیرید و روی دامنه کامل هر پا تمرکز کنید.',
    default_rest_sec: 45,
  },

  // شکم و کر (10)
  {
    name_fa: 'کرانچ سیم‌کش ایستاده',
    name_en: 'Cable Rope Crunch',
    primary_muscle: 'شکم',
    secondary_muscles: 'مورب شکمی',
    movement_type: 'core',
    equipment: 'دستگاه سیم‌کش و طناب',
    difficulty: 'beginner',
    form_tips: 'به جای خم شدن از لگن، قفسه سینه را به سمت ناف جمع کنید.',
    default_rest_sec: 60,
  },
  {
    name_fa: 'زیرشکم آویزان از بارفیکس',
    name_en: 'Hanging Leg Raise',
    primary_muscle: 'شکم',
    secondary_muscles: 'خم‌کننده ران، ساعد',
    movement_type: 'core',
    equipment: 'میله بارفیکس',
    difficulty: 'intermediate',
    form_tips: 'لگن را به سمت بالا بچرخانید و از تاب خوردن بدن جلوگیری کنید.',
    default_rest_sec: 60,
  },
  {
    name_fa: 'زیرشکم خلبانی',
    name_en: 'Captain Chair Knee Raise',
    primary_muscle: 'شکم',
    secondary_muscles: 'خم‌کننده ران',
    movement_type: 'core',
    equipment: 'پایه خلبانی',
    difficulty: 'beginner',
    form_tips: 'زانوها را آرام تا سینه بالا بیاورید و با کنترل پایین ببرید.',
    default_rest_sec: 60,
  },
  {
    name_fa: 'پلانک',
    name_en: 'Forearm Plank',
    primary_muscle: 'شکم',
    secondary_muscles: 'سرشانه، باسن، فیله',
    movement_type: 'core',
    equipment: 'وزن بدن',
    difficulty: 'beginner',
    form_tips: 'شکم و باسن را منقبض کنید و سر را در راستای ستون فقرات نگه دارید.',
    default_rest_sec: 45,
  },
  {
    name_fa: 'رول‌اوت چرخ شکم',
    name_en: 'Ab Wheel Rollout',
    primary_muscle: 'شکم',
    secondary_muscles: 'لت، سرشانه',
    movement_type: 'core',
    equipment: 'چرخ شکم',
    difficulty: 'intermediate',
    form_tips: 'از گود شدن کمر جلوگیری کنید و با منقبض کردن شکم برگردید.',
    default_rest_sec: 60,
  },
  {
    name_fa: 'چرخش روسی با وزنه',
    name_en: 'Weighted Russian Twist',
    primary_muscle: 'شکم',
    secondary_muscles: 'مورب شکمی',
    movement_type: 'core',
    equipment: 'صفحه وزنه / دمبل',
    difficulty: 'beginner',
    form_tips: 'ستون فقرات را صاف نگه دارید و چرخش را از تنه انجام دهید نه فقط دست‌ها.',
    default_rest_sec: 45,
  },
  {
    name_fa: 'کرانچ شیب‌دار',
    name_en: 'Decline Sit-Up',
    primary_muscle: 'شکم',
    secondary_muscles: 'خم‌کننده ران',
    movement_type: 'core',
    equipment: 'نیمکت شیب‌دار شکم',
    difficulty: 'beginner',
    form_tips: 'دست‌ها را پشت گوش نکشید و گردن را آزاد نگه دارید.',
    default_rest_sec: 60,
  },
  {
    name_fa: 'پالوف پرس سیم‌کش (ضد چرخش)',
    name_en: 'Cable Pallof Press',
    primary_muscle: 'شکم',
    secondary_muscles: 'مورب شکمی، سرشانه',
    movement_type: 'core',
    equipment: 'دستگاه سیم‌کش',
    difficulty: 'beginner',
    form_tips: 'در برابر کشش جانبی سیم‌کش مقاومت کنید و دست‌ها را صاف جلو ببرید.',
    default_rest_sec: 45,
  },
  {
    name_fa: 'دِد باگ (Dead Bug)',
    name_en: 'Dead Bug',
    primary_muscle: 'شکم',
    secondary_muscles: 'کر عمقی',
    movement_type: 'core',
    equipment: 'وزن بدن',
    difficulty: 'beginner',
    form_tips: 'گودی کمر را در تمام مدت حرکت به زمین چسبیده نگه دارید.',
    default_rest_sec: 45,
  },
  {
    name_fa: 'وودچاپر سیم‌کش (پهلو)',
    name_en: 'Cable Woodchopper',
    primary_muscle: 'شکم',
    secondary_muscles: 'مورب شکمی، سرشانه',
    movement_type: 'core',
    equipment: 'دستگاه سیم‌کش',
    difficulty: 'intermediate',
    form_tips: 'چرخش را از میان‌تنه و لگن انجام دهید و دست‌ها را کشیده نگه دارید.',
    default_rest_sec: 60,
  },

  // کاردیو و آمادگی جسمانی (7)
  {
    name_fa: 'پیاده‌روی شیب‌دار تردمیل',
    name_en: 'Incline Treadmill Walk',
    primary_muscle: 'کاردیو',
    secondary_muscles: 'ساق، باسن، همسترینگ',
    movement_type: 'cardio',
    equipment: 'تردمیل',
    difficulty: 'beginner',
    form_tips: 'شیب ۸ تا ۱۲ درصد با سرعت متوسط برای چربی‌سوزی کم‌فشار روی مفاصل.',
    default_rest_sec: 60,
  },
  {
    name_fa: 'اینتروال دوچرخه ثابت (HIIT)',
    name_en: 'Stationary Bike HIIT',
    primary_muscle: 'کاردیو',
    secondary_muscles: 'چهارسر، همسترینگ',
    movement_type: 'cardio',
    equipment: 'دوچرخه ثابت',
    difficulty: 'intermediate',
    form_tips: '۳۰ ثانیه سرعت بالا و ۶۰ ثانیه ریکاوری آرام در هر راند.',
    default_rest_sec: 60,
  },
  {
    name_fa: 'پله‌نوردی (استپ‌میل)',
    name_en: 'StairMaster Climber',
    primary_muscle: 'کاردیو',
    secondary_muscles: 'باسن، ساق، چهارسر',
    movement_type: 'cardio',
    equipment: 'دستگاه استپ‌میل',
    difficulty: 'intermediate',
    form_tips: 'به دسته‌ها تکیه ندهید تا شدت هوازی و درگیری باسن حفظ شود.',
    default_rest_sec: 60,
  },
  {
    name_fa: 'دستگاه قایقرانی (روئینگ)',
    name_en: 'Rowing Ergometer',
    primary_muscle: 'کاردیو',
    secondary_muscles: 'پشت، پا، کر',
    movement_type: 'cardio',
    equipment: 'دستگاه روئینگ',
    difficulty: 'beginner',
    form_tips: 'ابتدا با پاها هل دهید، سپس تنه را کمی عقب برده و در آخر دستگیره را بکشید.',
    default_rest_sec: 60,
  },
  {
    name_fa: 'الپتیکال',
    name_en: 'Elliptical Trainer',
    primary_muscle: 'کاردیو',
    secondary_muscles: 'کل بدن',
    movement_type: 'cardio',
    equipment: 'الپتیکال',
    difficulty: 'beginner',
    form_tips: 'ریتم تنفس یکنواخت و ضربان قلب در محدوده هوازی حفظ شود.',
    default_rest_sec: 60,
  },
  {
    name_fa: 'طناب زدن',
    name_en: 'Jump Rope',
    primary_muscle: 'کاردیو',
    secondary_muscles: 'ساق، سرشانه، ساعد',
    movement_type: 'cardio',
    equipment: 'طناب ورزشی',
    difficulty: 'beginner',
    form_tips: 'با مچ دست طناب را بچرخانید و پرش‌های کوتاه روی پنجه پا بزنید.',
    default_rest_sec: 45,
  },
  {
    name_fa: 'کتل‌بل سوئینگ',
    name_en: 'Kettlebell Swing',
    primary_muscle: 'کاردیو',
    secondary_muscles: 'همسترینگ، باسن، پشت، کر',
    movement_type: 'cardio',
    equipment: 'کتل‌بل',
    difficulty: 'intermediate',
    form_tips: 'نیروی حرکت از پرتاب انفجاری لگن می‌آید، نه از بالا کشیدن با بازوها.',
    default_rest_sec: 75,
  },
];

export interface DayTemplateSpec {
  name: string;
  muscle_groups: string;
  notes: string;
  exercises: {
    name_en: string;
    target_sets: number;
    target_reps: string;
    intensity_type: 'rpe' | 'percent' | 'rir';
    intensity_value: string;
    rest_sec: number;
  }[];
}

export interface ProgramTemplateSpec {
  name: string;
  goal_type: ProgramGoalType;
  system_type: ProgramSystemType;
  days_per_week: number;
  description: string;
  is_active: boolean;
  days: DayTemplateSpec[];
}

export const PROGRAM_TEMPLATES: ProgramTemplateSpec[] = [
  {
    name: 'برنامه Push / Pull / Legs کلاسیک (۳ روزه)',
    goal_type: 'hypertrophy',
    system_type: 'ppl',
    days_per_week: 3,
    description: 'ساختار متعادل برای رشد عضلانی و ریکاوری کامل با تقسیم‌بندی حرکات فشاری، کششی و پا.',
    is_active: true,
    days: [
      {
        name: 'Push (سینه، سرشانه، پشت بازو)',
        muscle_groups: 'سینه، سرشانه، پشت بازو',
        notes: 'تمرکز روی حرکات چندمفصلی سنگین در ابتدا و پمپ عضلانی در انتها',
        exercises: [
          { name_en: 'Barbell Bench Press', target_sets: 4, target_reps: '6-8', intensity_type: 'rpe', intensity_value: '8', rest_sec: 150 },
          { name_en: 'Incline Dumbbell Press', target_sets: 3, target_reps: '8-10', intensity_type: 'rpe', intensity_value: '8', rest_sec: 120 },
          { name_en: 'Seated Dumbbell Shoulder Press', target_sets: 3, target_reps: '8-12', intensity_type: 'rpe', intensity_value: '8', rest_sec: 120 },
          { name_en: 'Dumbbell Lateral Raise', target_sets: 4, target_reps: '12-15', intensity_type: 'rpe', intensity_value: '9', rest_sec: 60 },
          { name_en: 'Cable Crossover', target_sets: 3, target_reps: '12-15', intensity_type: 'rpe', intensity_value: '8.5', rest_sec: 75 },
          { name_en: 'Rope Triceps Pushdown', target_sets: 3, target_reps: '10-14', intensity_type: 'rpe', intensity_value: '9', rest_sec: 75 },
        ],
      },
      {
        name: 'Pull (پشت، سرشانه خلفی، جلو بازو)',
        muscle_groups: 'پشت، سرشانه، جلو بازو',
        notes: 'حفظ فرم ستون فقرات و کشش کامل کتف در هر تکرار',
        exercises: [
          { name_en: 'Barbell Bent-Over Row', target_sets: 4, target_reps: '6-10', intensity_type: 'rpe', intensity_value: '8', rest_sec: 120 },
          { name_en: 'Lat Pulldown', target_sets: 3, target_reps: '8-12', intensity_type: 'rpe', intensity_value: '8.5', rest_sec: 90 },
          { name_en: 'Seated Cable Row', target_sets: 3, target_reps: '10-12', intensity_type: 'rpe', intensity_value: '8.5', rest_sec: 90 },
          { name_en: 'Rope Face Pull', target_sets: 3, target_reps: '12-15', intensity_type: 'rpe', intensity_value: '8', rest_sec: 60 },
          { name_en: 'Standing Barbell Curl', target_sets: 3, target_reps: '8-12', intensity_type: 'rpe', intensity_value: '8.5', rest_sec: 75 },
          { name_en: 'Hammer Curl', target_sets: 3, target_reps: '10-12', intensity_type: 'rpe', intensity_value: '9', rest_sec: 75 },
        ],
      },
      {
        name: 'Legs (چهارسر، همسترینگ، ساق و شکم)',
        muscle_groups: 'پا، همسترینگ، ساق، شکم',
        notes: 'گرم کردن کامل مفصل لگن و زانو قبل از ست‌های اصلی اسکات',
        exercises: [
          { name_en: 'Barbell Back Squat', target_sets: 4, target_reps: '6-8', intensity_type: 'rpe', intensity_value: '8', rest_sec: 180 },
          { name_en: 'Romanian Deadlift (RDL)', target_sets: 3, target_reps: '8-10', intensity_type: 'rpe', intensity_value: '8', rest_sec: 150 },
          { name_en: 'Leg Press Machine', target_sets: 3, target_reps: '10-12', intensity_type: 'rpe', intensity_value: '8.5', rest_sec: 120 },
          { name_en: 'Lying Leg Curl', target_sets: 3, target_reps: '10-14', intensity_type: 'rpe', intensity_value: '8.5', rest_sec: 75 },
          { name_en: 'Standing Calf Raise', target_sets: 4, target_reps: '12-15', intensity_type: 'rpe', intensity_value: '9', rest_sec: 60 },
          { name_en: 'Cable Rope Crunch', target_sets: 3, target_reps: '12-15', intensity_type: 'rpe', intensity_value: '8.5', rest_sec: 60 },
        ],
      },
    ],
  },
  {
    name: 'برنامه Upper / Lower قدرت و حجم (۴ روزه)',
    goal_type: 'strength',
    system_type: 'upper_lower',
    days_per_week: 4,
    description: 'دو روز بالاتنه و دو روز پایین‌تنه با ترکیب تمرینات قدرتی و هایپرتروفی.',
    is_active: false,
    days: [
      {
        name: 'Upper A (بالاتنه قدرتی)',
        muscle_groups: 'سینه، پشت، سرشانه، بازو',
        notes: 'تمرکز بر افزایش تدریجی وزنه در پرس سینه و زیربغل',
        exercises: [
          { name_en: 'Barbell Bench Press', target_sets: 4, target_reps: '5-6', intensity_type: 'rpe', intensity_value: '8.5', rest_sec: 150 },
          { name_en: 'Barbell Bent-Over Row', target_sets: 4, target_reps: '6-8', intensity_type: 'rpe', intensity_value: '8.5', rest_sec: 120 },
          { name_en: 'Overhead Barbell Press', target_sets: 3, target_reps: '6-8', intensity_type: 'rpe', intensity_value: '8', rest_sec: 120 },
          { name_en: 'Lat Pulldown', target_sets: 3, target_reps: '8-10', intensity_type: 'rpe', intensity_value: '8', rest_sec: 90 },
          { name_en: 'Standing Barbell Curl', target_sets: 3, target_reps: '8-10', intensity_type: 'rpe', intensity_value: '8.5', rest_sec: 75 },
        ],
      },
      {
        name: 'Lower A (پایین‌تنه قدرتی)',
        muscle_groups: 'پا، همسترینگ، ساق',
        notes: 'اسکات سنگین + ددلیفت رومانیایی',
        exercises: [
          { name_en: 'Barbell Back Squat', target_sets: 4, target_reps: '5-6', intensity_type: 'rpe', intensity_value: '8.5', rest_sec: 180 },
          { name_en: 'Romanian Deadlift (RDL)', target_sets: 4, target_reps: '6-8', intensity_type: 'rpe', intensity_value: '8', rest_sec: 150 },
          { name_en: 'Leg Extension', target_sets: 3, target_reps: '10-12', intensity_type: 'rpe', intensity_value: '8.5', rest_sec: 75 },
          { name_en: 'Standing Calf Raise', target_sets: 4, target_reps: '12-15', intensity_type: 'rpe', intensity_value: '9', rest_sec: 60 },
        ],
      },
      {
        name: 'Upper B (بالاتنه هایپرتروفی)',
        muscle_groups: 'سینه، پشت، سرشانه، بازو',
        notes: 'تکرارهای متوسط رو به بالا با کنترل اکسنتریک',
        exercises: [
          { name_en: 'Incline Dumbbell Press', target_sets: 4, target_reps: '8-12', intensity_type: 'rpe', intensity_value: '8.5', rest_sec: 120 },
          { name_en: 'Seated Cable Row', target_sets: 4, target_reps: '10-12', intensity_type: 'rpe', intensity_value: '8.5', rest_sec: 90 },
          { name_en: 'Dumbbell Lateral Raise', target_sets: 4, target_reps: '12-15', intensity_type: 'rpe', intensity_value: '9', rest_sec: 60 },
          { name_en: 'Pec Deck Machine Fly', target_sets: 3, target_reps: '12-15', intensity_type: 'rpe', intensity_value: '9', rest_sec: 75 },
          { name_en: 'Rope Triceps Pushdown', target_sets: 3, target_reps: '10-14', intensity_type: 'rpe', intensity_value: '9', rest_sec: 75 },
          { name_en: 'Hammer Curl', target_sets: 3, target_reps: '10-14', intensity_type: 'rpe', intensity_value: '9', rest_sec: 75 },
        ],
      },
      {
        name: 'Lower B (پایین‌تنه هایپرتروفی و شکم)',
        muscle_groups: 'پا، همسترینگ، ساق، شکم',
        notes: 'تک‌پا و ایزوله برای تقارن عضلانی',
        exercises: [
          { name_en: 'Leg Press Machine', target_sets: 4, target_reps: '10-12', intensity_type: 'rpe', intensity_value: '8.5', rest_sec: 120 },
          { name_en: 'Bulgarian Split Squat', target_sets: 3, target_reps: '8-10', intensity_type: 'rpe', intensity_value: '8.5', rest_sec: 90 },
          { name_en: 'Seated Leg Curl', target_sets: 3, target_reps: '10-14', intensity_type: 'rpe', intensity_value: '8.5', rest_sec: 75 },
          { name_en: 'Seated Calf Raise', target_sets: 4, target_reps: '12-16', intensity_type: 'rpe', intensity_value: '9', rest_sec: 60 },
          { name_en: 'Hanging Leg Raise', target_sets: 3, target_reps: '10-15', intensity_type: 'rpe', intensity_value: '8.5', rest_sec: 60 },
        ],
      },
    ],
  },
  {
    name: 'برنامه Full Body جامع (۳ روزه)',
    goal_type: 'beginner',
    system_type: 'full_body',
    days_per_week: 3,
    description: 'مناسب برای ورزشکاران مبتدی تا متوسط یا افرادی با ۳ جلسه در هفته با فرکانس بالا برای هر عضله.',
    is_active: false,
    days: [
      {
        name: 'Full Body A',
        muscle_groups: 'کل بدن',
        notes: 'شروع با اسکات و پرس سینه',
        exercises: [
          { name_en: 'Barbell Back Squat', target_sets: 3, target_reps: '6-8', intensity_type: 'rpe', intensity_value: '8', rest_sec: 150 },
          { name_en: 'Barbell Bench Press', target_sets: 3, target_reps: '6-8', intensity_type: 'rpe', intensity_value: '8', rest_sec: 120 },
          { name_en: 'Lat Pulldown', target_sets: 3, target_reps: '8-12', intensity_type: 'rpe', intensity_value: '8', rest_sec: 90 },
          { name_en: 'Dumbbell Lateral Raise', target_sets: 3, target_reps: '12-15', intensity_type: 'rpe', intensity_value: '8.5', rest_sec: 60 },
          { name_en: 'Forearm Plank', target_sets: 3, target_reps: '45', intensity_type: 'rpe', intensity_value: '8', rest_sec: 45 },
        ],
      },
      {
        name: 'Full Body B',
        muscle_groups: 'کل بدن',
        notes: 'ددلیفت رومانیایی و پرس سرشانه',
        exercises: [
          { name_en: 'Romanian Deadlift (RDL)', target_sets: 3, target_reps: '8-10', intensity_type: 'rpe', intensity_value: '8', rest_sec: 150 },
          { name_en: 'Incline Dumbbell Press', target_sets: 3, target_reps: '8-10', intensity_type: 'rpe', intensity_value: '8', rest_sec: 120 },
          { name_en: 'Seated Cable Row', target_sets: 3, target_reps: '10-12', intensity_type: 'rpe', intensity_value: '8', rest_sec: 90 },
          { name_en: 'Standing Barbell Curl', target_sets: 3, target_reps: '10-12', intensity_type: 'rpe', intensity_value: '8.5', rest_sec: 75 },
          { name_en: 'Rope Triceps Pushdown', target_sets: 3, target_reps: '10-12', intensity_type: 'rpe', intensity_value: '8.5', rest_sec: 75 },
        ],
      },
      {
        name: 'Full Body C',
        muscle_groups: 'کل بدن',
        notes: 'پرس پا، بالاسینه و بارفیکس',
        exercises: [
          { name_en: 'Leg Press Machine', target_sets: 3, target_reps: '10-12', intensity_type: 'rpe', intensity_value: '8', rest_sec: 120 },
          { name_en: 'Overhead Barbell Press', target_sets: 3, target_reps: '6-8', intensity_type: 'rpe', intensity_value: '8', rest_sec: 120 },
          { name_en: 'One-Arm Dumbbell Row', target_sets: 3, target_reps: '10-12', intensity_type: 'rpe', intensity_value: '8.5', rest_sec: 90 },
          { name_en: 'Lying Leg Curl', target_sets: 3, target_reps: '10-12', intensity_type: 'rpe', intensity_value: '8.5', rest_sec: 75 },
          { name_en: 'Standing Calf Raise', target_sets: 3, target_reps: '12-15', intensity_type: 'rpe', intensity_value: '9', rest_sec: 60 },
        ],
      },
    ],
  },
  {
    name: 'برنامه Arnold Split پیشرفته (۶ روزه)',
    goal_type: 'advanced',
    system_type: 'arnold',
    days_per_week: 6,
    description: 'حجم تمرینی بالا با جفت‌سازی آنتاگونیست سینه/پشت، سرشانه/بازو و پا دو بار در هفته.',
    is_active: false,
    days: [
      {
        name: 'روز ۱: سینه و پشت (قدرتی)',
        muscle_groups: 'سینه، پشت',
        notes: 'حفظ ریتم تنفس بین ست‌های سینه و پشت',
        exercises: [
          { name_en: 'Barbell Bench Press', target_sets: 4, target_reps: '6-8', intensity_type: 'rpe', intensity_value: '8.5', rest_sec: 150 },
          { name_en: 'Barbell Bent-Over Row', target_sets: 4, target_reps: '6-8', intensity_type: 'rpe', intensity_value: '8.5', rest_sec: 120 },
          { name_en: 'Incline Dumbbell Press', target_sets: 3, target_reps: '8-10', intensity_type: 'rpe', intensity_value: '8.5', rest_sec: 120 },
          { name_en: 'Wide-Grip Pull-Up', target_sets: 3, target_reps: '8-12', intensity_type: 'rpe', intensity_value: '8.5', rest_sec: 120 },
          { name_en: 'Cable Crossover', target_sets: 3, target_reps: '12-15', intensity_type: 'rpe', intensity_value: '9', rest_sec: 75 },
        ],
      },
      {
        name: 'روز ۲: سرشانه و بازو',
        muscle_groups: 'سرشانه، جلو بازو، پشت بازو',
        notes: 'تاکید روی سرشانه میانی و حجم بازو',
        exercises: [
          { name_en: 'Overhead Barbell Press', target_sets: 4, target_reps: '6-8', intensity_type: 'rpe', intensity_value: '8', rest_sec: 120 },
          { name_en: 'Dumbbell Lateral Raise', target_sets: 4, target_reps: '12-15', intensity_type: 'rpe', intensity_value: '9', rest_sec: 60 },
          { name_en: 'Standing Barbell Curl', target_sets: 3, target_reps: '8-12', intensity_type: 'rpe', intensity_value: '8.5', rest_sec: 75 },
          { name_en: 'Skull Crusher (EZ-Bar)', target_sets: 3, target_reps: '8-12', intensity_type: 'rpe', intensity_value: '8.5', rest_sec: 75 },
          { name_en: 'Hammer Curl', target_sets: 3, target_reps: '10-12', intensity_type: 'rpe', intensity_value: '9', rest_sec: 60 },
          { name_en: 'Rope Triceps Pushdown', target_sets: 3, target_reps: '10-14', intensity_type: 'rpe', intensity_value: '9', rest_sec: 60 },
        ],
      },
      {
        name: 'روز ۳: پا و شکم',
        muscle_groups: 'پا، همسترینگ، ساق، شکم',
        notes: 'تمرین کامل پایین‌تنه',
        exercises: [
          { name_en: 'Barbell Back Squat', target_sets: 4, target_reps: '6-8', intensity_type: 'rpe', intensity_value: '8.5', rest_sec: 180 },
          { name_en: 'Romanian Deadlift (RDL)', target_sets: 4, target_reps: '8-10', intensity_type: 'rpe', intensity_value: '8', rest_sec: 150 },
          { name_en: 'Leg Extension', target_sets: 3, target_reps: '12-15', intensity_type: 'rpe', intensity_value: '9', rest_sec: 75 },
          { name_en: 'Lying Leg Curl', target_sets: 3, target_reps: '10-12', intensity_type: 'rpe', intensity_value: '8.5', rest_sec: 75 },
          { name_en: 'Standing Calf Raise', target_sets: 4, target_reps: '12-15', intensity_type: 'rpe', intensity_value: '9', rest_sec: 60 },
        ],
      },
      {
        name_fa_unused: '',
        name: 'روز ۴: سینه و پشت (هایپرتروفی)',
        muscle_groups: 'سینه، پشت',
        notes: 'زاویه‌های متنوع با دمبل و سیم‌کش',
        exercises: [
          { name_en: 'Dumbbell Bench Press', target_sets: 4, target_reps: '8-12', intensity_type: 'rpe', intensity_value: '8.5', rest_sec: 120 },
          { name_en: 'Seated Cable Row', target_sets: 4, target_reps: '10-12', intensity_type: 'rpe', intensity_value: '8.5', rest_sec: 90 },
          { name_en: 'Pec Deck Machine Fly', target_sets: 3, target_reps: '12-15', intensity_type: 'rpe', intensity_value: '9', rest_sec: 75 },
          { name_en: 'Lat Pulldown', target_sets: 3, target_reps: '10-12', intensity_type: 'rpe', intensity_value: '8.5', rest_sec: 90 },
        ],
      } as DayTemplateSpec,
      {
        name: 'روز ۵: سرشانه و بازو (پمپ)',
        muscle_groups: 'سرشانه، جلو بازو، پشت بازو',
        notes: 'کنترل کامل دامنه با سیم‌کش و دمبل',
        exercises: [
          { name_en: 'Arnold Dumbbell Press', target_sets: 4, target_reps: '8-12', intensity_type: 'rpe', intensity_value: '8.5', rest_sec: 90 },
          { name_en: 'Cable Lateral Raise', target_sets: 4, target_reps: '12-15', intensity_type: 'rpe', intensity_value: '9', rest_sec: 60 },
          { name_en: 'Rope Face Pull', target_sets: 3, target_reps: '12-15', intensity_type: 'rpe', intensity_value: '8.5', rest_sec: 60 },
          { name_en: 'Incline Dumbbell Curl', target_sets: 3, target_reps: '10-12', intensity_type: 'rpe', intensity_value: '9', rest_sec: 75 },
          { name_en: 'Overhead Cable Rope Extension', target_sets: 3, target_reps: '10-14', intensity_type: 'rpe', intensity_value: '9', rest_sec: 75 },
        ],
      },
      {
        name: 'روز ۶: پا و کر (هایپرتروفی)',
        muscle_groups: 'پا، همسترینگ، ساق، شکم',
        notes: 'پرس پا، لانگز و کر شدید',
        exercises: [
          { name_en: 'Leg Press Machine', target_sets: 4, target_reps: '10-12', intensity_type: 'rpe', intensity_value: '8.5', rest_sec: 120 },
          { name_en: 'Bulgarian Split Squat', target_sets: 3, target_reps: '10-12', intensity_type: 'rpe', intensity_value: '8.5', rest_sec: 90 },
          { name_en: 'Seated Leg Curl', target_sets: 3, target_reps: '12-15', intensity_type: 'rpe', intensity_value: '9', rest_sec: 75 },
          { name_en: 'Seated Calf Raise', target_sets: 4, target_reps: '15', intensity_type: 'rpe', intensity_value: '9', rest_sec: 60 },
          { name_en: 'Cable Rope Crunch', target_sets: 4, target_reps: '15', intensity_type: 'rpe', intensity_value: '9', rest_sec: 60 },
        ],
      },
    ],
  },
];

export function buildGeneratedDaysForSystem(
  systemType: ProgramSystemType,
  daysPerWeek: number
): DayTemplateSpec[] {
  if (systemType === 'ppl') {
    const base = PROGRAM_TEMPLATES[0].days;
    if (daysPerWeek <= 3) return base.slice(0, daysPerWeek);
    if (daysPerWeek === 4) {
      return [
        base[0],
        base[1],
        base[2],
        {
          name: 'Upper / نقاط ضعف (تکمیلی)',
          muscle_groups: 'سینه، پشت، سرشانه، بازو',
          notes: 'تمرکز روی حجم تکمیلی بالاتنه',
          exercises: [
            { name_en: 'Incline Dumbbell Press', target_sets: 3, target_reps: '8-12', intensity_type: 'rpe', intensity_value: '8', rest_sec: 120 },
            { name_en: 'Seated Cable Row', target_sets: 3, target_reps: '10-12', intensity_type: 'rpe', intensity_value: '8', rest_sec: 90 },
            { name_en: 'Cable Lateral Raise', target_sets: 4, target_reps: '12-15', intensity_type: 'rpe', intensity_value: '9', rest_sec: 60 },
            { name_en: 'Preacher Curl', target_sets: 3, target_reps: '10-12', intensity_type: 'rpe', intensity_value: '8.5', rest_sec: 75 },
            { name_en: 'Overhead Dumbbell Triceps Extension', target_sets: 3, target_reps: '10-12', intensity_type: 'rpe', intensity_value: '8.5', rest_sec: 75 },
          ],
        },
      ];
    }
    if (daysPerWeek === 5) {
      return [
        ...base,
        PROGRAM_TEMPLATES[1].days[0],
        PROGRAM_TEMPLATES[1].days[1],
      ];
    }
    return [
      { ...base[0], name: 'Push ۱ (قدرتی)' },
      { ...base[1], name: 'Pull ۱ (قدرتی)' },
      { ...base[2], name: 'Legs ۱ (اسکات محور)' },
      { ...base[0], name: 'Push ۲ (هایپرتروفی)' },
      { ...base[1], name: 'Pull ۲ (هایپرتروفی)' },
      { ...base[2], name: 'Legs ۲ (همسترینگ محور)' },
    ];
  }

  if (systemType === 'upper_lower') {
    const base = PROGRAM_TEMPLATES[1].days;
    if (daysPerWeek <= 4) return base.slice(0, Math.max(2, daysPerWeek));
    return [...base, { ...base[0], name: 'Upper C (شانه و بازو محور)' }].slice(0, daysPerWeek);
  }

  if (systemType === 'full_body') {
    const base = PROGRAM_TEMPLATES[2].days;
    const result: DayTemplateSpec[] = [];
    for (let i = 0; i < daysPerWeek; i++) {
      const tpl = base[i % base.length];
      result.push({ ...tpl, name: `Full Body ${i + 1}` });
    }
    return result;
  }

  if (systemType === 'arnold') {
    return PROGRAM_TEMPLATES[3].days.slice(0, Math.max(3, Math.min(6, daysPerWeek)));
  }

  if (systemType === 'bro_split') {
    const broDays: DayTemplateSpec[] = [
      {
        name: 'روز سینه',
        muscle_groups: 'سینه',
        notes: 'فشار چندزاویه‌ای روی عضلات سینه',
        exercises: [
          { name_en: 'Barbell Bench Press', target_sets: 4, target_reps: '6-8', intensity_type: 'rpe', intensity_value: '8.5', rest_sec: 150 },
          { name_en: 'Incline Dumbbell Press', target_sets: 4, target_reps: '8-10', intensity_type: 'rpe', intensity_value: '8.5', rest_sec: 120 },
          { name_en: 'Decline Barbell Bench Press', target_sets: 3, target_reps: '8-10', intensity_type: 'rpe', intensity_value: '8', rest_sec: 120 },
          { name_en: 'Cable Crossover', target_sets: 3, target_reps: '12-15', intensity_type: 'rpe', intensity_value: '9', rest_sec: 75 },
        ],
      },
      {
        name: 'روز پشت',
        muscle_groups: 'پشت',
        notes: 'ترکیب ضخامت و پهنای پشت',
        exercises: [
          { name_en: 'Conventional Deadlift', target_sets: 3, target_reps: '5', intensity_type: 'rpe', intensity_value: '8.5', rest_sec: 180 },
          { name_en: 'Wide-Grip Pull-Up', target_sets: 4, target_reps: '8-10', intensity_type: 'rpe', intensity_value: '8.5', rest_sec: 120 },
          { name_en: 'Barbell Bent-Over Row', target_sets: 4, target_reps: '8-10', intensity_type: 'rpe', intensity_value: '8.5', rest_sec: 120 },
          { name_en: 'Seated Cable Row', target_sets: 3, target_reps: '10-12', intensity_type: 'rpe', intensity_value: '8.5', rest_sec: 90 },
        ],
      },
      {
        name: 'روز سرشانه',
        muscle_groups: 'سرشانه',
        notes: 'توسعه کامل هر سه سر دلتوئید',
        exercises: [
          { name_en: 'Overhead Barbell Press', target_sets: 4, target_reps: '6-8', intensity_type: 'rpe', intensity_value: '8.5', rest_sec: 120 },
          { name_en: 'Dumbbell Lateral Raise', target_sets: 4, target_reps: '12-15', intensity_type: 'rpe', intensity_value: '9', rest_sec: 60 },
          { name_en: 'Rear Delt Dumbbell Fly', target_sets: 4, target_reps: '12-15', intensity_type: 'rpe', intensity_value: '9', rest_sec: 60 },
          { name_en: 'Barbell Shrug', target_sets: 3, target_reps: '10-12', intensity_type: 'rpe', intensity_value: '8.5', rest_sec: 75 },
        ],
      },
      {
        name: 'روز پا',
        muscle_groups: 'پا، همسترینگ، ساق',
        notes: 'تمرین سنگین و کامل پایین‌تنه',
        exercises: [
          { name_en: 'Barbell Back Squat', target_sets: 4, target_reps: '6-8', intensity_type: 'rpe', intensity_value: '8.5', rest_sec: 180 },
          { name_en: 'Leg Press Machine', target_sets: 4, target_reps: '10-12', intensity_type: 'rpe', intensity_value: '8.5', rest_sec: 120 },
          { name_en: 'Romanian Deadlift (RDL)', target_sets: 3, target_reps: '8-10', intensity_type: 'rpe', intensity_value: '8', rest_sec: 150 },
          { name_en: 'Lying Leg Curl', target_sets: 3, target_reps: '10-12', intensity_type: 'rpe', intensity_value: '8.5', rest_sec: 75 },
          { name_en: 'Standing Calf Raise', target_sets: 4, target_reps: '12-15', intensity_type: 'rpe', intensity_value: '9', rest_sec: 60 },
        ],
      },
      {
        name: 'روز بازو و شکم',
        muscle_groups: 'جلو بازو، پشت بازو، شکم',
        notes: 'تمرکز بر پمپ و تقارن بازو',
        exercises: [
          { name_en: 'Standing Barbell Curl', target_sets: 4, target_reps: '8-12', intensity_type: 'rpe', intensity_value: '8.5', rest_sec: 75 },
          { name_en: 'Close-Grip Bench Press', target_sets: 4, target_reps: '6-10', intensity_type: 'rpe', intensity_value: '8.5', rest_sec: 120 },
          { name_en: 'Hammer Curl', target_sets: 3, target_reps: '10-12', intensity_type: 'rpe', intensity_value: '9', rest_sec: 75 },
          { name_en: 'Rope Triceps Pushdown', target_sets: 3, target_reps: '10-14', intensity_type: 'rpe', intensity_value: '9', rest_sec: 60 },
          { name_en: 'Hanging Leg Raise', target_sets: 3, target_reps: '12-15', intensity_type: 'rpe', intensity_value: '8.5', rest_sec: 60 },
        ],
      },
      {
        name: 'روز کر و کاردیو تکمیلی',
        muscle_groups: 'شکم، کاردیو',
        notes: 'آمادگی قلبی-عروقی و ثبات میان‌تنه',
        exercises: [
          { name_en: 'Cable Rope Crunch', target_sets: 4, target_reps: '15', intensity_type: 'rpe', intensity_value: '8.5', rest_sec: 60 },
          { name_en: 'Forearm Plank', target_sets: 3, target_reps: '60', intensity_type: 'rpe', intensity_value: '8', rest_sec: 45 },
          { name_en: 'Incline Treadmill Walk', target_sets: 1, target_reps: '25', intensity_type: 'rpe', intensity_value: '7', rest_sec: 60 },
        ],
      },
    ];
    return broDays.slice(0, Math.max(3, Math.min(6, daysPerWeek)));
  }

  // Custom blank days
  const customDays: DayTemplateSpec[] = [];
  for (let i = 1; i <= daysPerWeek; i++) {
    customDays.push({
      name: `روز تمرین ${i}`,
      muscle_groups: 'سفارشی',
      notes: '',
      exercises: [],
    });
  }
  return customDays;
}

export function ensureSeedData(db: Database.Database): void {
  const profileCount = db.prepare('SELECT COUNT(*) as c FROM profile').get() as { c: number };
  if (profileCount.c === 0) {
    db.prepare(`
      INSERT INTO profile (
        id, name, age, weight_kg, height_cm, experience_level, weekly_days,
        preferred_system, unit, number_locale, calendar_type, theme, accent,
        default_rest_sec, sound_enabled, haptic_enabled, onboarded
      ) VALUES (
        1, 'ورزشکار آیرون‌لاگ', 26, 78, 178, 'intermediate', 3,
        'ppl', 'kg', 'fa', 'jalali', 'dark', 'lime',
        90, 1, 1, 0
      )
    `).run();
  }

  const exCount = db.prepare('SELECT COUNT(*) as c FROM exercises').get() as { c: number };
  if (exCount.c === 0) {
    const insertEx = db.prepare(`
      INSERT INTO exercises (
        name_fa, name_en, primary_muscle, secondary_muscles, movement_type,
        equipment, difficulty, form_tips, default_rest_sec, is_custom
      ) VALUES (
        @name_fa, @name_en, @primary_muscle, @secondary_muscles, @movement_type,
        @equipment, @difficulty, @form_tips, @default_rest_sec, 0
      )
    `);
    const insertMany = db.transaction((items: SeedExercise[]) => {
      for (const item of items) insertEx.run(item);
    });
    insertMany(SEED_EXERCISES);
  }

  const progCount = db.prepare('SELECT COUNT(*) as c FROM training_programs').get() as { c: number };
  if (progCount.c === 0) {
    const insertProgram = db.prepare(`
      INSERT INTO training_programs (name, goal_type, system_type, days_per_week, description, is_active, version)
      VALUES (?, ?, ?, ?, ?, ?, 1)
    `);
    const insertDay = db.prepare(`
      INSERT INTO training_days (program_id, day_order, name, muscle_groups, notes)
      VALUES (?, ?, ?, ?, ?)
    `);
    const insertProgEx = db.prepare(`
      INSERT INTO program_exercises (
        training_day_id, exercise_id, sort_order, target_sets, target_reps,
        intensity_type, intensity_value, rest_sec, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, '')
    `);
    const findExByEn = db.prepare('SELECT id FROM exercises WHERE name_en = ? LIMIT 1');

    const seedPrograms = db.transaction(() => {
      for (const tpl of PROGRAM_TEMPLATES) {
        const pRes = insertProgram.run(
          tpl.name,
          tpl.goal_type,
          tpl.system_type,
          tpl.days_per_week,
          tpl.description,
          tpl.is_active ? 1 : 0
        );
        const programId = Number(pRes.lastInsertRowid);

        tpl.days.forEach((day, dIdx) => {
          const dRes = insertDay.run(programId, dIdx + 1, day.name, day.muscle_groups, day.notes);
          const dayId = Number(dRes.lastInsertRowid);

          day.exercises.forEach((exSpec, eIdx) => {
            const found = findExByEn.get(exSpec.name_en) as { id: number } | undefined;
            if (found) {
              insertProgEx.run(
                dayId,
                found.id,
                eIdx + 1,
                exSpec.target_sets,
                exSpec.target_reps,
                exSpec.intensity_type,
                exSpec.intensity_value,
                exSpec.rest_sec
              );
            }
          });
        });
      }
    });
    seedPrograms();
  }
}
