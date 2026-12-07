/**
 * Lifecycle email templates. Subject lines and previews are deliberately discreet:
 * no mention of symptoms, conditions, sexuality or lesson topics, because emails
 * can be seen on lock screens and shared devices.
 */
export const emailTemplateSeeds = [
  { key: "welcome", subject: "Welcome to {{brand}}", body: "Hello{{name}},\n\nYour {{brand}} account is ready. You can explore at your own pace — nothing is required, and you can change your preferences or delete your account at any time.\n\n{{siteUrl}}/app\n\n— The {{brand}} team" },
  { key: "getting_started", subject: "Getting started with {{brand}}", body: "Hello{{name}},\n\nA few ideas for finding your way around: Today shows suggestions, Journey holds the 12-week programme, and Saved keeps anything you want to return to.\n\n{{siteUrl}}/app" },
  { key: "new_content", subject: "New in your {{brand}} library", body: "Hello{{name}},\n\nNew lessons have been added to the library.\n\n{{siteUrl}}/app/explore" },
  { key: "saved_reminder", subject: "Something you saved on {{brand}}", body: "Hello{{name}},\n\nYou saved some resources to come back to. They are waiting in Saved whenever you are ready.\n\n{{siteUrl}}/app/saved" },
  { key: "membership_confirmation", subject: "Your {{brand}} membership is confirmed", body: "Hello{{name}},\n\nThank you — your membership ({{plan}}) is active. You can manage or cancel it at any time in your account.\n\n{{siteUrl}}/app/profile/subscription" },
  { key: "renewal_reminder", subject: "Your {{brand}} membership renews soon", body: "Hello{{name}},\n\nYour membership ({{plan}}) renews on {{date}} for {{amount}}. If you would like to cancel, you can do so in two clicks before that date.\n\n{{siteUrl}}/app/profile/subscription" },
  { key: "cancellation_confirmation", subject: "Your {{brand}} membership has been cancelled", body: "Hello{{name}},\n\nYour membership has been cancelled and will not renew. You keep access until {{date}}.\n\n{{siteUrl}}/app/profile/subscription" },
  { key: "feedback_request", subject: "A quick question from {{brand}}", body: "Hello{{name}},\n\nWould you tell us how useful and accessible {{brand}} feels? It takes one minute and is anonymous.\n\n{{siteUrl}}/app/profile" },
  { key: "partner_invite", subject: "An invitation to {{brand}}", body: "Hello,\n\n{{inviter}} has invited you to a learning space on {{brand}}. Accept the invitation here:\n\n{{link}}\n\nThis link expires in 14 days." },
];
