import LegalDocument from '../components/LegalDocument';

/** How to delete the account without the app: Google Play links to this page from the store listing. */
const copy = {
  "ru": {
    "title": "Как удалить аккаунт Kailauz",
    "back": "На главную",
    "updated": "Последнее обновление: 25 декабря 2026",
    "intro": "Аккаунт и данные можно удалить в любой момент: в приложении или письмом.",
    "sections": [
      {
        "title": "В приложении",
        "body": "Откройте «Настройки → Удалить аккаунт» и подтвердите удаление."
      },
      {
        "title": "Без приложения",
        "body": "Если приложения нет или войти не получается, напишите на support@kailauz.com с почты аккаунта."
      },
      {
        "title": "Что будет дальше",
        "body": "Доступ закрывается сразу, и 30 дней аккаунт можно восстановить. Потом мы удаляем:\n- аккаунт и библиотеку;\n- отзывы и фото;\n- обращения и записи о подписке."
      },
      {
        "title": "Удалить только часть данных",
        "body": "Аккаунт удалять не обязательно. Напишите на support@kailauz.com с почты аккаунта, какие данные удалить. Мы ответим в течение 10 рабочих дней."
      },
      {
        "title": "Что остаётся",
        "body": "- Книги, добавленные вручную, остаются в каталоге без связи с вами.\n- Удалённые данные могут какое-то время оставаться в резервных копиях, пока те не обновятся. Для другого мы их не используем."
      },
      {
        "title": "Что отменить отдельно",
        "body": "Подписку в App Store или Google Play и новости сайта."
      }
    ]
  },
  "en": {
    "title": "Delete your Kailauz account",
    "back": "Back to home",
    "updated": "Last updated: December 25, 2026",
    "intro": "You can delete your account and data at any time, in the app or by email.",
    "sections": [
      {
        "title": "In the app",
        "body": "Open Settings → Delete account and confirm."
      },
      {
        "title": "Without the app",
        "body": "If you do not have the app or cannot sign in, write to support@kailauz.com from the account’s email."
      },
      {
        "title": "What happens next",
        "body": "Access closes right away, and you can restore the account for 30 days. Then we delete:\n- the account and library;\n- reviews and photos;\n- support requests and subscription records."
      },
      {
        "title": "Delete only some data",
        "body": "You do not have to delete your account. Write to support@kailauz.com from the account’s email and tell us what to delete. We will reply within 10 working days."
      },
      {
        "title": "What stays",
        "body": "- Books you added by hand stay in the catalog without a link to you.\n- Deleted data may stay in backups for some time until they are replaced. We do not use it for anything else."
      },
      {
        "title": "Cancel separately",
        "body": "An App Store or Google Play subscription and the website news."
      }
    ]
  }
};

export default function DeleteAccountPage({ lang = 'ru' }) {
  return <LegalDocument copy={copy[lang]} lang={lang} slug="delete-account" />;
}
