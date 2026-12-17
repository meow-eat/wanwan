# Screen map

Every file in `design/screens/` is a static copy of one app screen (390x844). Open `design/index.html` in a browser to see them all. Routes are suggestions; links between screens show the intended flow. Hex colours inside these files are design-source only: never copy them into app code, use the tokens.

## 1 · Start: sign in, install & system states

| Screen file | Title | Suggested route |
|---|---|---|
| `Login.html` | Login | `/login` |
| `LoginError.html` | Login — error | `/login (error state)` |
| `Signup.html` | Sign up (Google or username) | `/signup` |
| `SignupError.html` | Sign up — error | `/signup (error state)` |
| `Recovery.html` | Recovery code | `/signup/recovery-code` |
| `Welcome.html` | Welcome — how will you use it? | `/welcome` |
| `Forgot.html` | Forgot password | `/forgot` |
| `InstallIOS.html` | Add to Home — iPhone | `/install/ios` |
| `InstallAndroid.html` | Add to Home — Android | `/install/android` |
| `NotifyAsk.html` | Notifications ask | `(modal) ask for push permission` |
| `Offline.html` | Offline | `/offline (service worker fallback)` |
| `LoadError.html` | Something went wrong | `error.tsx` |
| `NotFound.html` | Page not found | `not-found.tsx` |

## 2 · Today, calendar, to-do & events

| Screen file | Title | Suggested route |
|---|---|---|
| `Today.html` | Home — Today + to-do | `/ (tab Home)` |
| `TodayEmpty.html` | Today — empty | `/ (empty state)` |
| `AddTodo.html` | Add to-do | `(sheet) new to-do` |
| `EditTodo.html` | Edit to-do | `(sheet) edit to-do` |
| `AddEvent.html` | Add event | `/events/new` |
| `EditEvent.html` | Edit event | `/events/[id]/edit` |
| `EventDetail.html` | Event detail | `/events/[id]` |
| `DeleteEvent.html` | Delete event | `(sheet) delete event` |
| `FindDate.html` | Find a date | `/events/new/find-date` |
| `CalDay.html` | Calendar — day | `/calendar/day` |
| `CalWeek.html` | Calendar — week | `/calendar/week` |
| `CalMonth.html` | Calendar — month | `/calendar/month` |

## 3 · Plans (day by day)

| Screen file | Title | Suggested route |
|---|---|---|
| `Plans.html` | Plans | `/plans` |
| `PlanEditor.html` | Plan editor | `/plans/new` |
| `AddPlanTask.html` | Add plan task | `(sheet) add plan task` |
| `PlanDays.html` | Plan day by day | `/plans/[id]/days` |
| `PlanSplit.html` | Split a range | `/plans/[id]/split` |
| `PlanPreview.html` | Plan preview | `/plans/[id]/preview` |
| `PlanDetail.html` | Plan detail | `/plans/[id]` |

## 4 · Groups, invites & My person

| Screen file | Title | Suggested route |
|---|---|---|
| `GroupsSolo.html` | Groups — no Duo yet | `/groups (no Duo yet)` |
| `Groups.html` | Groups — with Duo | `/groups (with Duo)` |
| `GroupDetail.html` | Group — events | `/groups/[id]` |
| `GroupMembers.html` | Group — members | `/groups/[id]/members` |
| `GroupMoney.html` | Group — money | `/groups/[id]/money` |
| `GroupMemories.html` | Group — memories | `/groups/[id]/memories` |
| `NewGroup.html` | New group | `/groups/new` |
| `Invite.html` | Invite — link + QR | `/groups/[id]/invite` |
| `JoinPreview.html` | Join preview | `/join/[token]` |
| `JoinExpired.html` | Join — expired link | `/join/[token] (expired)` |
| `JoinFull.html` | Join — group full | `/join/[token] (full)` |
| `LeaveGroup.html` | Leave group | `(sheet) leave group` |
| `DeleteGroup.html` | Delete group | `(sheet) delete group` |
| `AddPerson.html` | Add my person (Duo) | `/my-person/add` |

## 5 · Money

| Screen file | Title | Suggested route |
|---|---|---|
| `AddExpense.html` | Add expense | `/groups/[id]/expenses/new` |
| `AddExpenseFX.html` | Add expense — foreign | `/groups/[id]/expenses/new (foreign currency)` |
| `Settlement.html` | Settle up | `/groups/[id]/settle` |
| `PayQR.html` | Pay with QR | `/groups/[id]/settle/pay` |
| `PaymentProfile.html` | Get paid (PromptPay) | `/settings/get-paid` |

## 6 · Settings

| Screen file | Title | Suggested route |
|---|---|---|
| `SettingsW.html` | Settings | `/settings` |
| `EditProfile.html` | Edit profile + photo | `/settings/profile` |
| `PhotoUpload.html` | Photo upload (auto-shrink) | `/settings/profile/photo` |
| `AccountSecurity.html` | Sign-in & recovery | `/settings/security` |
| `NotifSettings.html` | Notifications | `/settings/notifications` |
| `AddBirthday.html` | Add birthday | `/settings/special-days/new` |
| `DeleteAccount.html` | Delete account | `/settings/security/delete-account` |

## 7 · Wishlist & memories (everyone)

| Screen file | Title | Suggested route |
|---|---|---|
| `WishSolo.html` | Wishlist | `/wishlist (solo)` |
| `WishSoloEmpty.html` | Wishlist — empty | `/wishlist (solo, empty)` |
| `AddItemSolo.html` | New wish | `/wishlist/new` |
| `ItemDetailSolo.html` | Wish detail | `/wishlist/[id]` |
| `MarkDoneSolo.html` | Mark as done | `(sheet) mark done` |
| `DeleteConfirmSolo.html` | Delete wish | `(sheet) delete wish` |
| `Categories.html` | Categories | `/wishlist/categories` |
| `DeleteConfirm.html` | Delete — confirm | `(sheet) delete shared wish` |
| `Memories.html` | Memories | `/memories` |
| `MemoriesEmpty.html` | Memories — empty | `/memories (empty)` |

## 8 · Duo only: My person, shared wishlist & special days

| Screen file | Title | Suggested route |
|---|---|---|
| `MyPerson.html` | My person | `/my-person` |
| `EditNickname.html` | Edit name (only you see) | `/my-person/nickname` |
| `RemovePerson.html` | Remove my person | `(sheet) remove my person` |
| `Main.html` | Together | `/wishlist (Duo, Together)` |
| `Mine.html` | My list | `/wishlist (Duo, Mine)` |
| `PartnerList.html` | Partner's list | `/wishlist (Duo, partner's)` |
| `Empty.html` | Together — empty | `/wishlist (Duo, empty)` |
| `PartnerEmpty.html` | Partner's list — empty | `/wishlist (Duo, partner's empty)` |
| `AddItem.html` | Add item | `/wishlist/new (Duo)` |
| `ItemDetail.html` | Item detail | `/wishlist/[id] (Duo)` |
| `ItemPrivate.html` | Item — private | `/wishlist/[id] (private)` |
| `ItemPartner.html` | Item — partner's | `/wishlist/[id] (partner's)` |
| `MarkDone.html` | Mark as done | `(sheet) mark done (Duo)` |
| `History.html` | History | `/my-person/history` |
| `SpecialDay.html` | Special days | `/my-person/special-days` |

## 9 · Old colour experiments (not used)

| Screen file | Title | Suggested route |
|---|---|---|
| `HomeDark.html` | Home — dark (eye comfort) | `(old experiment, not used)` |
| `HomeSoft.html` | Home — soft light | `(old experiment, not used)` |

