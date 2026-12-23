# Screen map

Every file in `design/screens/` is a static copy of one app screen (390x844). Open `design/index.html` in a browser to see them all. Routes are suggestions; links between screens show the intended flow. Hex colours inside these files are design-source only: never copy them into app code, use the tokens.

## 1 · Start: welcome, sign up & sign in

| Screen file | Title | Suggested route |
|---|---|---|
| `Welcome.html` | Welcome — how will you use it? | `/welcome` |
| `Signup.html` | Sign up (Google or username) | `/signup` |
| `SignupError.html` | Sign up — error | `/signup (error state)` |
| `Recovery.html` | Recovery code | `/signup/recovery-code` |
| `Login.html` | Login | `/login` |
| `LoginError.html` | Login — error | `/login (error state)` |
| `Forgot.html` | Forgot password | `/forgot` |

## 2 · Install, permissions & system states

| Screen file | Title | Suggested route |
|---|---|---|
| `InstallIOS.html` | Add to Home — iPhone | `/install/ios` |
| `InstallAndroid.html` | Add to Home — Android | `/install/android` |
| `NotifyAsk.html` | Notifications ask | `(modal) ask for push permission` |
| `Offline.html` | Offline | `/offline (service worker fallback)` |
| `LoadError.html` | Something went wrong | `error.tsx` |
| `NotFound.html` | Page not found | `not-found.tsx` |

## 3 · Today & daily to-do

| Screen file | Title | Suggested route |
|---|---|---|
| `Today.html` | Home — Today + to-do | `/ (tab Home)` |
| `TodayEmpty.html` | Today — empty | `/ (empty state)` |
| `AddTodo.html` | Add to-do | `(sheet) new to-do` |
| `EditTodo.html` | Edit to-do | `(sheet) edit to-do` |

## 4 · Calendar

| Screen file | Title | Suggested route |
|---|---|---|
| `CalDay.html` | Calendar — day | `/calendar/day` |
| `CalWeek.html` | Calendar — week | `/calendar/week` |
| `CalMonth.html` | Calendar — month | `/calendar/month` |

## 5 · Events: add, edit & details

| Screen file | Title | Suggested route |
|---|---|---|
| `AddEvent.html` | Add event | `/events/new` |
| `AddEventMultiDay.html` | New event — several days | `/events/new (several days, all day on)` |
| `RepeatPick.html` | Repeat | `(sheet) repeat` |
| `RemindPick.html` | Remind me | `(sheet) remind me, multi-select` |
| `BusyPick.html` | What do friends see? | `(sheet) what friends see` |
| `EditEvent.html` | Edit event | `/events/[id]/edit` |
| `EventDetail.html` | Event detail | `/events/[id]` |
| `DeleteEvent.html` | Delete event | `(sheet) delete event` |

## 6 · Itinerary: event card & pages

| Screen file | Title | Suggested route |
|---|---|---|
| `EventDetailTrip.html` | Event detail — trip | `/events/[id] (multi-day, with itinerary card)` |
| `EventDetailItinEmpty.html` | Event detail — no itinerary yet | `/events/[id] (one-day, itinerary empty)` |
| `EventDetailItinView.html` | Event detail — view only | `/events/[id] (view only, not the owner)` |
| `Itinerary.html` | Itinerary — trip | `/events/[id]/itinerary (multi-day)` |
| `ItinerarySingle.html` | Itinerary — one-day event | `/events/[id]/itinerary (one-day)` |
| `ItineraryEmpty.html` | Itinerary — empty | `/events/[id]/itinerary (empty)` |
| `ItineraryLoading.html` | Itinerary — loading | `/events/[id]/itinerary (loading skeleton)` |
| `ItineraryView.html` | Itinerary — view only | `/events/[id]/itinerary (view only)` |

## 7 · Itinerary: add, edit & delete

| Screen file | Title | Suggested route |
|---|---|---|
| `AddItineraryItem.html` | Add itinerary item | `(sheet) add itinerary item, multi-day` |
| `AddItineraryItemSingle.html` | Add itinerary item — one-day event | `(sheet) add itinerary item, one-day` |
| `AddItineraryItemError.html` | Add itinerary item — save failed | `(sheet) add itinerary item, save failed` |
| `EditItineraryItem.html` | Edit itinerary item | `(sheet) edit itinerary item` |
| `DeleteItineraryItem.html` | Delete itinerary item — confirm | `(sheet) delete itinerary item` |
| `ShrinkTrip.html` | Shorten trip — confirm | `(sheet) shorten event, itinerary items will be removed` |

## 8 · Find a date (friends vote)

| Screen file | Title | Suggested route |
|---|---|---|
| `AddEventPoll.html` | New event — find a date | `/events/new (Find a date mode)` |
| `FindDate.html` | Find a date | `/events/new/find-date` |
| `PickDate.html` | Pick the date — confirm | `(sheet) pick the date` |

## 9 · Plans: list & detail

| Screen file | Title | Suggested route |
|---|---|---|
| `Plans.html` | Plans | `/plans` |
| `PlansEmpty.html` | Plans — empty | `/plans (no plans yet)` |
| `PlansLoading.html` | Plans — loading | `/plans (loading skeleton)` |
| `PlanDetail.html` | Plan detail | `/plans/[id]` |
| `PlanDetailNotApplied.html` | Plan — not applied | `/plans/[id] (not applied)` |
| `PlanDetailEnded.html` | Plan — finished | `/plans/[id] (finished)` |
| `PlanDetailLoading.html` | Plan — loading | `/plans/[id] (loading skeleton)` |
| `DeletePlan.html` | Delete plan — confirm | `(sheet) delete plan` |

## 10 · Plans: create & edit

| Screen file | Title | Suggested route |
|---|---|---|
| `PlanEditor.html` | Plan editor | `/plans/new` |
| `PlanEditorOver.html` | New plan — over the limit | `/plans/new (over 1,000 to-dos, red)` |
| `PlanEditorEdit.html` | Edit plan | `/plans/[id]/edit` |
| `PlanEditorError.html` | Plan editor — save failed | `/plans/[id]/edit (save failed)` |
| `AddPlanTask.html` | Add plan task | `(sheet) add plan task` |
| `AddPlanTaskDates.html` | Add task — dates | `(sheet) add task, Dates mode` |
| `EditPlanTask.html` | Edit task | `(sheet) edit task` |

## 11 · Plans: fill the days & apply

| Screen file | Title | Suggested route |
|---|---|---|
| `PlanDays.html` | Plan day by day | `/plans/[id]/days` |
| `PlanSplit.html` | Split a range | `/plans/[id]/split` |
| `PlanPaste.html` | Paste a list | `/plans/[id]/paste` |
| `PlanPasteOver.html` | Paste — too many lines | `/plans/[id]/paste (too many lines)` |
| `OverwriteDays.html` | Replace days? | `(sheet) replace filled days` |
| `PlanPreview.html` | Plan preview | `/plans/[id]/preview` |
| `PlanPreviewLimit.html` | Preview — over the limit | `/plans/[id]/preview (over 1,000 to-dos)` |

## 12 · Wishlist (everyone)

| Screen file | Title | Suggested route |
|---|---|---|
| `WishSolo.html` | Wishlist | `/wishlist (solo)` |
| `WishSoloEmpty.html` | Wishlist — empty | `/wishlist (solo, empty)` |
| `AddItemSolo.html` | New wish | `/wishlist/new` |
| `ItemDetailSolo.html` | Wish detail | `/wishlist/[id]` |
| `MarkDoneSolo.html` | Mark as done | `(sheet) mark done` |
| `DeleteConfirmSolo.html` | Delete wish | `(sheet) delete wish` |

## 13 · Categories & memories

| Screen file | Title | Suggested route |
|---|---|---|
| `Categories.html` | Categories | `/settings/categories` |
| `CategoryEdit.html` | Edit category | `/settings/categories/[id]` |
| `DeleteCategory.html` | Delete category — confirm | `(sheet) delete category` |
| `Memories.html` | Memories | `/memories` |
| `MemoriesEmpty.html` | Memories — empty | `/memories (empty)` |

## 14 · Groups

| Screen file | Title | Suggested route |
|---|---|---|
| `GroupsEmpty.html` | Groups — empty | `/groups (no groups yet)` |
| `GroupsSolo.html` | Groups — no Duo yet | `/groups (no Duo yet)` |
| `Groups.html` | Groups — with Duo | `/groups (with Duo)` |
| `NewGroup.html` | New group | `/groups/new` |
| `GroupDetail.html` | Group — events | `/groups/[id]` |
| `GroupMembers.html` | Group — members | `/groups/[id]/members` |
| `GroupMemories.html` | Group — memories | `/groups/[id]/memories` |

## 15 · Invites, joining & leaving groups

| Screen file | Title | Suggested route |
|---|---|---|
| `Invite.html` | Invite — link + QR | `/groups/[id]/invite` |
| `RevokeLink.html` | Revoke invite link — confirm | `(sheet) revoke invite link` |
| `JoinPreview.html` | Join preview | `/join/[token]` |
| `JoinExpired.html` | Join — expired link | `/join/[token] (expired)` |
| `JoinFull.html` | Join — group full | `/join/[token] (full)` |
| `LeaveGroup.html` | Leave group | `(sheet) leave group` |
| `DeleteGroup.html` | Delete group | `(sheet) delete group` |
| `GroupArchived.html` | Group — deleted (read-only) | `/groups/[id] (deleted, read-only)` |

## 16 · Money

| Screen file | Title | Suggested route |
|---|---|---|
| `GroupMoney.html` | Group — money | `/groups/[id]/money` |
| `AddExpense.html` | Add expense | `/groups/[id]/expenses/new` |
| `AddExpenseFX.html` | Add expense — foreign | `/groups/[id]/expenses/new (foreign currency)` |
| `Settlement.html` | Settle up | `/groups/[id]/settle` |
| `PayQR.html` | Pay with QR | `/groups/[id]/settle/pay` |
| `PaymentProfile.html` | Get paid (PromptPay) | `/settings/get-paid` |

## 17 · My person: add & manage (Duo)

| Screen file | Title | Suggested route |
|---|---|---|
| `AddPerson.html` | Add my person — intro | `/my-person/add` |
| `AddPersonInvite.html` | Add my person — invite ready | `/my-person/invite` |
| `MyPerson.html` | My person | `/my-person` |
| `EditNickname.html` | Edit name (only you see) | `/my-person/nickname` |
| `RemovePerson.html` | Remove my person | `(sheet) remove my person` |

## 18 · My person: shared wishlist & history (Duo)

| Screen file | Title | Suggested route |
|---|---|---|
| `Main.html` | Together | `/wishlist (Duo, Together)` |
| `Mine.html` | My list | `/wishlist (Duo, Mine)` |
| `PartnerList.html` | Partner's list | `/wishlist (Duo, partner's)` |
| `Empty.html` | Together — empty | `/wishlist (Duo, empty)` |
| `PartnerEmpty.html` | Partner's list — empty | `/wishlist (Duo, partner's empty)` |
| `History.html` | History | `/my-person/history` |
| `AddItem.html` | Add item | `/wishlist/new (Duo)` |
| `ItemDetail.html` | Item detail | `/wishlist/[id] (Duo)` |
| `ItemPrivate.html` | Item — private | `/wishlist/[id] (private)` |
| `ItemPartner.html` | Item — partner's | `/wishlist/[id] (partner's)` |
| `MarkDone.html` | Mark as done | `(sheet) mark done (Duo)` |
| `MakeShared.html` | Make shared — confirm | `(sheet) make shared` |
| `DeleteConfirm.html` | Delete — confirm | `(sheet) delete shared wish` |

## 19 · Special days

| Screen file | Title | Suggested route |
|---|---|---|
| `SpecialDay.html` | Special days | `/my-person/special-days` |
| `AddBirthday.html` | Add birthday | `/settings/special-days/new` |
| `AddAnniversary.html` | Add special day — anniversary | `/settings/special-days/new (Anniversary tab)` |
| `AddSpecialOther.html` | Add special day — other | `/settings/special-days/new (Other tab)` |

## 20 · Settings & profile

| Screen file | Title | Suggested route |
|---|---|---|
| `SettingsW.html` | Settings | `/settings` |
| `EditProfile.html` | Edit profile + photo | `/settings/profile` |
| `AvatarPick.html` | Choose a character (profile) | `/settings/profile/character` |
| `PhotoUpload.html` | Photo upload (auto-shrink) | `/settings/profile/photo` |
| `EditProfilePhoto.html` | Profile — photo set (Remove photo) | `/settings/profile (photo set)` |
| `AccountSecurity.html` | Sign-in & recovery | `/settings/security` |
| `NotifSettings.html` | Notifications | `/settings/notifications` |
| `DeleteAccount.html` | Delete account | `/settings/security/delete-account` |

## 21 · Old colour experiments (not used)

| Screen file | Title | Suggested route |
|---|---|---|
| `HomeDark.html` | Home — dark (eye comfort) | `(old experiment, not used)` |
| `HomeSoft.html` | Home — soft light | `(old experiment, not used)` |

