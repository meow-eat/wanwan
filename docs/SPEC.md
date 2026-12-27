# Wanwan — Product & Technical Spec

Dec 16, 2026 · @Just3rd

## Overview

Wanwan (วันวัน) คือเว็บแอป (PWA) ปฏิทินชีวิตประจำวันสำหรับเรื่องส่วนตัว ไม่รวมงาน ใช้คนเดียวได้เต็มที่ และใช้ร่วมกับเพื่อนหรือคนใกล้ชิดผ่าน group (กลุ่ม) ได้ จดนัดและ to-do รายวัน, ทำแพลนที่กระจายเป็น to-do, ชวนเพื่อนโหวตหาวันว่าง, RSVP, คอมเมนต์, หารค่าใช้จ่ายพร้อม QR พร้อมเพย์ และรวมรูปของแต่ละนัดเป็น Memories มี Wishlist ส่วนตัว และถ้ามี My person (duo) ก็มี Wishlist ที่แชร์, วันสำคัญและ History ร่วมกัน แอปเปิดให้ใครก็สมัครได้ และ self-host บนคอม Linux ที่บ้าน

**Goals**

- เปิดแอปมาแล้วรู้ทันทีว่าวันนี้ทำอะไร: นัดของวัน + to-do ของวัน
- นัดกับเพื่อนจบในที่เดียว: โหวตหาวันว่าง, RSVP, คอมเมนต์ ไม่ต้องไล่ถามใน LINE
- หารเงินหลังไปเที่ยวได้ครบในแอป: รู้ว่าใครต้องจ่ายใคร และมี QR พร้อมเพย์ให้สแกน
- ความเป็นส่วนตัวจริง: เพื่อนเห็นปฏิทินเราเป็น Busy เฉพาะตอนโหวตหาวัน ซ่อนรายนัดได้ และของที่ private มองไม่เห็นเลย
- ค่าใช้จ่ายรายเดือนเป็นศูนย์ (เสียแค่ค่าโดเมนต่อปี)

**Non-goals (v1)**

- แอป native บน App Store / Play Store
- เรื่องงาน (ประชุม, deadline งาน) และปฏิทินองค์กร
- แชทในแอป (มีแค่คอมเมนต์ใต้นัด)
- Export / ซิงก์กับ Google Calendar หรือ Apple Calendar (อยู่ในรายการ Later)
- ระบบเช็กว่าเงินโอนเข้าจริงอัตโนมัติ (ต้องต่อ API ธนาคารหรือ payment gateway ซึ่งเสียเงิน)
- UI ภาษาไทย (UI เป็นอังกฤษ แต่พิมพ์ข้อมูลเป็นภาษาไทยได้เต็มที่)
- group ที่มีสมาชิกเกิน 20 คน

## Decisions (final)

สิ่งที่ตัดสินใจแล้วและใช้เป็นหลักของเอกสารนี้ รายละเอียดอยู่ในหัวข้อถัดไป

**Product**

- ใช้คนเดียวเป็นค่าเริ่มต้น: ปฏิทิน, to-do รายวัน, Plans, Wishlist ใช้ได้ครบโดยไม่ต้องมีใคร
- เมนูล่าง 4 แท็บเท่ากันทุกคน: Home · Groups · Wishlist · Memories
- My person (duo) มีได้ 1 คนต่อ user เป็นทางเลือก เพิ่มจาก Groups → My person หรือ Settings เท่านั้น (ไม่ผ่าน New group) ด้วยลิงก์/QR ส่วนตัวที่ใช้ครั้งเดียวและหมดอายุใน 24 ชม. แต่ละคนตั้ง "ชื่อเรียกที่เห็นแค่เรา" ให้อีกฝ่ายได้
- friends group สูงสุด 20 คน และ user อยู่ได้สูงสุด 20 group เชิญด้วยลิงก์และ QR ลิงก์หมดอายุได้
- ใน friends group เฉพาะคนสร้างนัดแก้นัดได้ ถ้าเขาออกจากกลุ่ม เจ้าของ group รับโอนและแก้หรือลบได้ แต่ย้ายหรือซ่อนไม่ได้ (duo แก้ได้ทั้งคู่) คนอื่น RSVP คอมเมนต์ เพิ่มค่าใช้จ่ายและรูปได้
- ความเป็นส่วนตัว: เพื่อนเห็นปฏิทินเราเป็น Busy เฉพาะตอนโหวตหาวัน นัด Hidden ไม่เห็นแม้แต่ Busy to-do เป็นของส่วนตัวเสมอ
- Memories มาจาก wish ที่กด Done และรูปของทุกนัด
- ค่าใช้จ่าย: หารเท่ากันหรือกำหนดเอง หลายสกุลเงิน QR พร้อมเพย์สร้างในเครื่อง (THB เท่านั้น ใช้เบอร์มือถือหรือ e-Wallet ID ไม่ใช้เลขบัตรประชาชน) โอนแล้วแล้วผู้รับยืนยัน แหล่งอัตราแลกเปลี่ยนเป็นค่าสมมติที่เปลี่ยนได้จุดเดียว
- UI เป็นภาษาอังกฤษ พิมพ์ข้อมูลภาษาไทยได้ timezone ตามเครื่อง
- ยังไม่ทำใน v1: Google sign-in, อีเมลกู้รหัส, export ไป iCal/Google Calendar, วันหยุดไทย, ตรวจเงินโอนอัตโนมัติ

**Technical**

- repo ใหม่ เริ่มจากศูนย์ commit ในชื่อเจ้าของโปรเจกต์ ไม่มี Co-Authored-By
- (เปลี่ยน 2026-12-23) Deploy หลังจบ milestone 3 บน **Vercel Hobby + Neon free** (โซนสิงคโปร์): ฟรีทั้งหมดและไม่กรอกบัตร ใช้ URL `*.vercel.app` ไปก่อน รูปเก็บใน database ชั่วคราว (ทบทวนใน milestone 8) `docker compose` ยังต้องใช้ได้ สำหรับ dev และเผื่อย้ายที่ (ดู Hosting)
- เข้าสู่ระบบด้วย username + password และกู้บัญชีด้วย recovery code (Google และอีเมลมาทีหลัง)
- backup สองชั้น: ทุกคืนในเครื่อง และสำเนาเข้ารหัสขึ้นคลาวด์ที่ฟรี
- สีทุกตัวมีชื่อ (design tokens 48 ตัว) ห้าม hardcode ค่าสีในโค้ด
- โค้ดต้องมีประสิทธิภาพ ดูแลง่าย แยก component ไม่ hardcode และมีเทส ตามหัวข้อ Engineering standards
- ดีไซน์: 85 หน้าใน Wanwan — App Screens ใช้เป็นฐานตอน build ปรับเล็กน้อยได้ระหว่างทาง

## Users, groups and privacy

1 account อยู่ได้หลาย group (กลุ่ม) group มี 2 แบบ: duo (2 คน) และ friends (สูงสุด 20 คน) ข้อมูลที่แชร์ผูกกับ `group_id` ส่วนข้อมูลส่วนตัว (นัดส่วนตัว, to-do) ผูกกับ user ทุก query ฝั่ง server กรองด้วยสิทธิ์ของคนที่ล็อกอินอยู่เสมอ แต่ละ group มีเจ้าของ (owner) 1 คน คือคนสร้าง ถ้าเจ้าของออก สมาชิกที่อยู่มานานที่สุดเป็นเจ้าของต่อ

| ชนิด group | สมาชิก | แก้นัดได้ | เห็นรายละเอียดนัด | ฟีเจอร์เพิ่ม |
| --- | --- | --- | --- | --- |
| duo | 2 คน | ทั้งคู่แก้ได้ทุกนัด | เห็นของกันและกัน ยกเว้นนัดที่ตั้ง Hidden | Wishlist ที่แชร์ (Together · Mine · ของอีกฝ่าย), วันที่คบกัน, วันสำคัญ, Memories, History |
| friends | 2–20 คน | คนสร้างนัด (หรือเจ้าของ group ที่รับโอน) | เห็นนัดที่แชร์เข้า group นั้น ส่วนปฏิทินส่วนตัวของเพื่อนเห็นเป็น Busy ตอนโหวตหาวันเท่านั้น | RSVP, โหวตวัน, คอมเมนต์, ค่าใช้จ่าย, รูปต่อนัด |

**การมองเห็นของแต่ละรายการ**

| อยู่ที่ | เจ้าของเห็น | คนอื่นเห็น | แก้ได้ |
| --- | --- | --- | --- |
| นัดใน friends group | ✓ | สมาชิกเห็นเต็ม | คนสร้าง หรือเจ้าของ group ที่รับโอน (RSVP, คอมเมนต์, ค่าใช้จ่าย, รูป ทุกคนทำได้) |
| นัดใน duo group | ✓ | แฟนเห็นเต็ม | ทั้งคู่ |
| นัดส่วนตัว | ✓ | เพื่อน: Busy ตอนโหวตเท่านั้น · แฟน: เห็นเต็ม | เจ้าของ |
| นัดที่ตั้ง Hidden | ✓ | ✗ ไม่เห็นแม้แต่ Busy | ตามชนิดนัด |
| To-do รายวัน | ✓ | ✗ | เจ้าของ |
| Together (duo) | ✓ | ✓ | ทั้งคู่ มี history |
| Mine · shared | ✓ | ✓ (view only) | เจ้าของ |
| Mine · private | ✓ | ✗ มองไม่เห็นเลย ไม่มีแม้แต่จำนวน | เจ้าของ |

- **Busy:** คิดจากนัดทุกอย่างของเรา (นัดส่วนตัว + นัดใน group อื่น) ที่ไม่ได้ Hidden ส่งให้ client เป็นช่วงเวลาอย่างเดียว ไม่มีชื่อ สถานที่ หรือ group ต้นทาง และให้เฉพาะสมาชิก group ที่กำลังโหวตหาวันกับเรา “นัดของเรา” คือ นัดที่เราสร้างเองและยังเป็นของเรา (ยกเว้นที่ตอบ Can't go), นัดที่เราตอบ Going และนัดของ duo (ถูกเชิญแต่ยังไม่ตอบ ไม่นับ; นัดที่รับโอนจากคนที่ออกจาก group ไม่นับ)
- **Hidden:** ตั้งรายนัดได้ นัด Hidden ไม่ถูกนับเป็น Busy ด้วย ใน Settings มีสวิตช์ "Hide new events from friends by default" (ปิดเป็นค่าตั้งต้น) มีผลกับนัดที่สร้างใหม่เท่านั้น ไม่แตะนัดเดิม และยังสลับรายนัดได้เสมอ
- การกรองสิทธิ์ทำที่ server (และ Postgres RLS ซ้อนอีกชั้น) ข้อมูลที่ไม่มีสิทธิ์เห็นไม่เคยถูกส่งไปที่ client ของคนอื่น
- duo group: แฟนกด "Do it together" บน item shared ของเราได้ = สร้างสำเนาใหม่ใน Together + แจ้งเรา (item ต้นทางไม่เปลี่ยน) เจ้าของกด "Move to Together" = ย้าย item จริง
- ไม่มีใครรีเซ็ตรหัสผ่านให้อีกคนได้ รวมถึงเจ้าของ group เพราะจะทำให้เห็นข้อมูลส่วนตัวได้

## Features

**Events (นัด)** — หน่วยหลักของปฏิทิน ช่องที่บังคับมีแค่ชื่อกับวัน

| Field | บังคับ | หมายเหตุ |
| --- | --- | --- |
| Title | ✓ | ไทย/อังกฤษ, ≤ 120 ตัวอักษร |
| When | ✓ | วัน + เวลาเริ่ม/จบ หรือ All day; จบคนละวัน = หลายวัน |
| Group | — | ว่าง = นัดส่วนตัว; เลือก group = แชร์เข้า group นั้น |
| Hidden | — | ซ่อนจากเพื่อน (ไม่นับเป็น Busy ด้วย) ค่าเริ่มต้นตาม Settings |
| Repeat | — | ไม่ซ้ำ · ทุกวัน · ทุกสัปดาห์ · ทุกเดือน · ทุกปี + สิ้นสุดเป็นวันที่หรือจำนวนครั้ง |
| Reminder | — | ไม่เตือน · 10 นาที · 1 ชม. · 1 วัน ก่อนเริ่ม เลือกได้หลายอัน (เสนอค่าเริ่มต้น 1 ชม.) |
| Category | — | เลือกจาก categories |
| Place · Link · Note | — | ข้อความ + ปุ่ม Open in Maps · URL 1 อัน · ≤ 2,000 ตัวอักษร |

**Repeating events** — เก็บเป็น rule เดียว (RRULE) แล้วขยายเป็นแต่ละครั้งตอนอ่าน v1 แก้และลบได้แบบ "ทั้งชุด" เท่านั้น ส่วน "ข้ามครั้งนี้" และ "แก้เฉพาะครั้งนี้" อยู่ใน Later การเตือนใช้กับทุกครั้งที่ขยายออกมา

**Itinerary (กำหนดการของนัด)** — รายการว่าในนัดนี้จะทำอะไร เช่น ทริป 24–26 แยกเป็นวัน ไม่เกี่ยวกับ Plans (ไม่สร้าง to-do)

- ใช้ได้กับนัดกี่วันก็ได้ รวมนัดวันเดียว
- แต่ละรายการ: วัน (อยู่ในช่วงของนัด) + ชื่อ (บังคับ, ≤ 120 ตัวอักษร); เวลาเริ่ม, Place, Link, Note ไม่บังคับ
- เรียงตามวัน แล้วตามเวลา; รายการไม่มีเวลาอยู่บนสุดของวันนั้น ตามลำดับที่เพิ่ม
- เวลาเป็นเวลาท้องถิ่นของที่ที่ไป (`time` ล้วน) ไม่แปลงตาม time zone ของเครื่อง
- เห็น: ทุกคนที่เห็นรายละเอียดนัด; คนที่เห็นแค่ Busy ไม่ได้รับข้อมูลนี้เลย
- แก้: friends และ duo group สมาชิกทุกคนแก้ได้ (แม้ตัวนัดใน friends group แก้ได้คนเดียว); นัดส่วนตัวแก้ได้เฉพาะเจ้าของ
- ไม่ขึ้นเป็นนัดในปฏิทิน ไม่มี RSVP ไม่แจ้งเตือน
- ย้ายวันของนัด รายการย้ายตาม (คงเป็นวันที่เท่าไรของนัด); หดช่วงวันจนมีรายการตกขอบ ต้องยืนยันก่อนว่าจะลบกี่รายการ ไม่ลบเงียบๆ
- นัดซ้ำไม่มี Itinerary (นัดที่มีรายการแล้วตั้ง Repeat ไม่ได้จนกว่าจะลบรายการ); นัดที่ยังโหวตหาวันเพิ่มได้หลังเลือกวันแล้ว

**RSVP** — (friends group เท่านั้น เช่นเดียวกับ Date poll; duo group มีแค่ Comments) สมาชิก group ตอบ Going / Maybe / Not going ได้ตลอดและเปลี่ยนได้ ย้ายนัดไปกลุ่มอื่นแล้วคำตอบเดิมถูกล้าง หน้านัดโชว์รายชื่อแต่ละกลุ่มกับคนที่ยังไม่ตอบ ผู้สร้างนัดได้ push เมื่อมีคนตอบ (ปิดได้) วันเกิดและวันสำคัญไม่มี RSVP

**Date poll (โหวตหาวัน)** — ผู้สร้างเลือก "Find a date" แทนการใส่เวลา แล้วเสนอ 2–10 ช่วงเวลา สมาชิกติ๊กช่วงที่ว่าง หน้าโหวตโชว์ว่าแต่ละช่วงมีใครติ๊กแล้วและใคร Busy (จากปฏิทินของเขาที่ไม่ Hidden) ผู้สร้างกด "Pick" ที่ช่วงนั้น → นัดได้เวลาจริง poll ปิด ทุกคนได้ push (ตั้งแต่ M5) ระหว่างโหวตนัดยังไม่ขึ้นปฏิทิน แต่ขึ้นในหน้า group ว่า "Voting · x of y voted" (group ที่ถูกลบ: "Voting closed") ช่วงที่เลยเวลาแล้วโหวตและเลือกไม่ได้

- ตัวเลือกแต่ละอันเป็นช่วงเวลา หรือ all day หลายวันก็ได้ ปฏิเสธวันที่ผ่านไปแล้วและตัวเลือกที่ซ้ำกันเป๊ะ (ซ้อนกันบางส่วนได้)
- เฉพาะ friends group ไม่เป็น Hidden ไม่ Repeat ไม่มี Reminder ตอนสร้าง
- ระหว่างโหวต RSVP และ Comments ได้ คำตอบ RSVP ยังอยู่หลังเลือกวัน
- ระหว่างโหวต คนที่มีสิทธิ์แก้นัดแก้ได้แค่ Title, Category, Place, Link, Note (แก้ตัวเลือกวันและ group ไม่ได้) และลบได้

**Comments** — ใต้ทุกนัดใน group เป็นข้อความล้วน ≤ 1,000 ตัวอักษร ลบของตัวเองได้ ไม่มีแชทหรือ reaction

**Expenses (หารค่าใช้จ่าย)** — เพิ่มได้ในนัดของ friends group และ duo group

- ฟอร์ม: ชื่อรายการ, จำนวนเงิน + สกุลเงิน, ใครจ่าย (ค่าเริ่มต้นคือเรา), หารเท่ากันระหว่างคนที่เลือก หรือกำหนดรายคน (ยอดรวมต้องเท่ากับจำนวนเงิน), แนบสลิป/ใบเสร็จ 1 รูป
- หลายสกุลเงิน: แต่ละ group มีสกุลหลัก (ค่าเริ่มต้น THB) ถ้ารายการใช้สกุลอื่น แอปใส่อัตราแลกเปลี่ยนให้อัตโนมัติจากอัตราที่แคชรายวัน และผู้ใช้แก้เลขเองได้ เก็บอัตราและที่มา (auto / manual) ไว้กับรายการ
- สรุปยอด (Settlement summary): คำนวณยอดสุทธิของทุกคนเป็นสกุลหลัก แล้วแสดงจำนวนการโอนน้อยที่สุดว่าใครจ่ายใคร (คำนวณตอนเปิดหน้า ไม่เก็บซ้ำ)
- จ่ายเงิน: ผู้รับตั้งเลขพร้อมเพย์ในโปรไฟล์ (เบอร์มือถือหรือ e-Wallet ID เท่านั้น ไม่รับเลขบัตรประชาชน) ผู้จ่ายกด Pay แล้วแอปสร้าง QR พร้อมเพย์พร้อมยอดในเครื่องเอง (แพ็กเกจ promptpay-qr + qrcode ไม่มีค่าใช้จ่าย) ใช้ได้เฉพาะยอดเป็นบาท
- สถานะ: pending → transferred (ผู้จ่ายกด "โอนแล้ว") → confirmed (ผู้รับกด "ได้รับแล้ว") ผู้รับกดบันทึกเองได้ถ้าได้เงินสด แอปไม่เช็กว่าเงินเข้าจริงอัตโนมัติ
- เลขพร้อมเพย์เห็นได้เฉพาะสมาชิกที่มียอดต้องจ่ายคนนั้น และแสดงตอนเปิด QR เท่านั้น

**Daily to-do** — อยู่ในหน้า Today ใต้ลิสต์นัดของวัน มีช่องพิมพ์เร็ว ติ๊กเสร็จ ลากเรียง ลบ เป็นของส่วนตัวคนเดียว ไม่แชร์ให้ใครและไม่แจ้งเตือน ของที่ยังไม่เสร็จจากวันก่อนเลื่อนมาวันนี้เองตอนเปิด Today พร้อมป้ายบอกว่าค้างมากี่วัน เพิ่ม to-do ล่วงหน้าในวันอื่นได้

**Plans (แพลนส่วนตัว)** — เลือกเรื่องที่อยากทำเป็นแพลน เช่น "แพลนเรียน" แล้วแอปกระจายเป็น to-do รายวันให้ และกลับมาแก้ทั้งแพลนทีเดียวได้

- สร้างแพลน: ชื่อ + ช่วงวัน (เริ่มและสิ้นสุด ไม่เกิน 366 วัน) + รายการงาน (task) แต่ละ task มีชื่อ, detail (ไม่บังคับ แสดงใต้ชื่อ to-do เหมือนกันทุกวัน) และวันที่ทำ: ทุกวัน · เลือกวันในสัปดาห์ (เช่น จ/พ/ศ) · วันที่เฉพาะ (เพิ่มหลายวันได้) ตัวอย่าง: "อ่านบทใหม่" จ/พ/ศ, "ทำแบบฝึกหัด" ส/อา, "ทบทวน" วันที่เฉพาะ
- Preview ก่อน Apply: บอกจำนวน to-do ที่จะสร้าง / เปลี่ยน / ลบ (ไม่เขียน DB จนกว่าจะกด Apply) แล้ว to-do ทุกวันในช่วงจะขึ้นใน Today พร้อมป้ายชื่อแพลน กดป้ายเพื่อเปิดแพลน
- แก้ทั้งแพลน: เปลี่ยนชื่อ task, วันในสัปดาห์, ช่วงวัน, เพิ่ม/ลบ task → Preview → Apply จะสร้างใหม่ แก้ หรือลบ to-do ตั้งแต่วันนี้เป็นต้นไปให้ตรงกับแพลนเสมอ (ทั้ง Apply ครั้งแรกและครั้งต่อๆ ไป) เฉพาะที่ยังไม่ติ๊กและยังไม่ถูกแก้เอง; ของที่ติ๊กแล้วและของวันก่อนหน้าไม่ถูกแตะ
- แก้ to-do ตัวเดียวได้ (ชื่อ/วัน) จะถูกตัดออกจากแพลน (detached) และไม่ถูกเขียนทับเมื่อแก้แพลน
- to-do ของแพลนที่ลบหรือย้ายเอง Apply ไม่สร้างกลับมา (ยกเว้น day by day ที่ลบแล้ว ถ้าเขียนข้อความใหม่ของวันนั้น จะสร้างอีกครั้ง); ของที่ค้างเลื่อนมาวันนี้ Apply ไม่แตะ
- แพลนถูกบันทึกก่อน Apply ได้ และมีป้าย Not applied เมื่อ to-do ยังไม่ตรงกับแพลน
- ลบแพลน: เลือกลบ to-do ในอนาคตที่ยังไม่ทำด้วย หรือเก็บไว้เป็น to-do ธรรมดา; แพลนที่จบแล้ว archive ได้
- หน้า Plan detail: progress (ติ๊กแล้ว / ทั้งหมด), รายการ task, ปุ่ม Edit plan; แพลนเป็นของส่วนตัวคนเดียว ไม่แชร์ใน group
- โหมดแพลนและตัวช่วยกรอก: เลือก Same every day หรือ Day by day (เลือกวันในสัปดาห์ที่ใช้ได้ เก็บข้อความรายวันใน `plan_days` เช่น “Ch. 3 หน้า 45–60” แต่ละข้อความเป็น to-do หนึ่งอันที่ใช้ข้อความนั้นเป็นชื่อ) มีตัวช่วย Split a range (แบ่งช่วงเท่าๆ กันตามวันที่เลือก) และ Paste a list (บรรทัดละวัน)

**Event photos** — แต่ละคนอัปรูป "ดีที่สุด" ของนัดได้สูงสุด 10 รูปต่อคนต่อนัด เปลี่ยนหรือลบของตัวเองได้ รูปของทุกคนรวมเป็นอัลบั้มของนัด สมาชิก group เห็นทั้งหมด นัดที่มีรูปไปอยู่ใน Memories ของ group เป็นโพลารอยด์ ใช้ได้ทั้ง friends และ duo

**Groups and invites** — สร้าง group ด้วยชื่อ + ชนิด เชิญด้วยลิงก์ที่ส่งใน LINE ได้ และ QR ของลิงก์เดียวกันที่เพื่อนสแกนเข้ากลุ่มได้เลย (สร้าง QR ในเบราว์เซอร์ ไม่มีค่าใช้จ่าย)

- ลิงก์: `APP_URL/join/<token>` เจ้าของเลือกอายุลิงก์ได้ (1 วัน · 7 วัน · 30 วัน) และเพิกถอนได้ เจ้าของสร้างลิงก์ใหม่ได้เสมอ
- หน้า join โชว์ชื่อ group ชื่อคนเชิญ และจำนวนสมาชิก ก่อนกดเข้าร่วม ถ้ายังไม่ล็อกอินให้ไป Login/Sign up แล้วกลับมาหน้า join เดิม
- duo group ลิงก์ใช้ได้ 1 คนแล้วปิดทันที friends group ใช้ได้หลายคนจนหมดอายุหรือ group เต็ม 20 คน
- ออกจาก group ได้ทุกคน ถ้าเจ้าของออก สมาชิกที่อยู่มานานสุดเป็นเจ้าของต่อ เจ้าของลบ group ได้ (ดู Leaving groups and data lifecycle)

**Accounts and onboarding** — username ไม่ซ้ำทั้งระบบ (3–20 ตัว a–z 0–9 \_) สมัครด้วย nickname + username + password ได้ recovery code 8 คำ (แสดงครั้งเดียว ติ๊ก “I saved it” ก่อนไปต่อ) หลังสมัครเข้าหน้า Welcome: Just for me → Today, With friends or family → New group, With my person → Add my person หรือ Skip for now (คำตอบไม่ถูกเก็บเป็นการตั้งค่า) มีคู่มือติดตั้ง PWA ทั้ง iPhone (Safari → Share → Add to Home Screen) และ Android (Chrome ⋮ → Install app) และหน้าขอสิทธิ์แจ้งเตือน รูปโปรไฟล์เลือกจากเครื่องหรือถ่ายใหม่ ครอปเป็นวงกลม ย่อฝั่งเครื่องก่อนอัป Google sign-in และอีเมลกู้รหัสยังไม่อยู่ใน v1 (ดู Build plan)

**My person (Duo)** — มีได้ 1 คนต่อ user เป็นทางเลือก เพิ่มจาก Groups → My person หรือ Settings → My person ด้วยลิงก์/QR ส่วนตัว ใช้ครั้งเดียว หมดอายุ 24 ชม. หน้า My person รวม Shared wishlist, Special days (ครบรอบ นับวัน), History, Memories และปุ่มลบ Duo (ของที่แชร์เก็บไว้ 30 วัน เพิ่มคนเดิมกลับมาใน 30 วันแล้วคืนมา และอีกฝ่ายได้รับแจ้ง)

**Timezone** — แต่ละคนมี timezone ตามเครื่อง (ตั้งอัตโนมัติจากเบราว์เซอร์ แก้เองได้ใน Settings) นัดที่มีเวลาเก็บเป็นจุดเวลา UTC พร้อม timezone ของคนสร้าง แล้วแสดงตาม timezone ของคนดู ถ้าต่างจาก timezone ของนัดจะมีป้ายบอก เช่น "19:00 Bangkok" ส่วน All day, วันเกิด, วันสำคัญ และ to-do เก็บเป็นวันที่ล้วน ไม่ขยับตาม timezone

**Wishlist และฟีเจอร์ของ Duo** — Wishlist ใช้คนเดียวได้ (ส่วนตัว ไม่มีตัวเลือก Together หรือ Private) ถ้ามี My person จะเปิดรายการที่แชร์ได้ (Together · Mine · ของอีกฝ่าย) มีรายละเอียดต่อไปนี้ แต่ละคนตั้ง "ชื่อเรียกที่เห็นแค่เรา" ให้อีกฝ่ายได้ (หน้า Edit name จากการ์ดบนหน้า My person) ใช้แทนชื่อเขาในแท็บรายการ, History, ปุ่ม Remove และการแจ้งเตือนบนอุปกรณ์เรา เขาไม่เห็นชื่อนี้ เก็บเป็นคอลัมน์ `partner_nickname` ในแถวสมาชิก duo ของฝ่ายที่ตั้ง ถ้าไม่ตั้งใช้ชื่อโปรไฟล์ของเขา

**Wishlist items (รายการที่อยากทำ)** — หน่วยหลักของแอป ชื่อเป็นช่องเดียวที่บังคับ

| Field | บังคับ | หมายเหตุ |
| --- | --- | --- |
| Title | ✓ | ไทย/อังกฤษ, ≤ 120 ตัวอักษร |
| List | ✓ | เฉพาะเมื่อมี My person: Together หรือ Mine (default ตามหน้าที่กด +) ใช้คนเดียวไม่มีช่องนี้ |
| Visibility | — | เฉพาะ Mine ใน Duo: private / shared (default shared) |
| Category | — | เลือกจาก categories ของคู่ |
| Starts / Ends | — | วัน + เวลา หรือ All day; ends คนละวัน = หลายวัน; ไม่ใส่ = Someday |
| Place | — | ข้อความ + ปุ่ม Open in Maps (ค้นด้วยข้อความนั้น) |
| Link | — | URL 1 อัน |
| Note | — | ≤ 2,000 ตัวอักษร |

**Together** — แบ่งเป็น Planned (มีวัน, เรียงตามวัน) และ Someday (เรียงตามที่เพิ่มล่าสุด) กรองด้วย category ได้ ของที่แฟนเพิ่มแล้วเรายังไม่เคยเปิดดูมีป้าย New

**Lists** — แท็บ Mine / {ชื่อเรียกที่เราตั้ง หรือชื่อโปรไฟล์ของอีกฝ่าย}'s; การ์ดทุกใบบอกว่าใครเห็นได้ + ปุ่ม Move to Together (ของเรา) / Do it together (ของแฟน)

**Home (Calendar)** — วันที่วันนี้, ปฏิทิน (เปิดมาเป็นสัปดาห์ กดกางเป็นเดือน), ลิสต์นัดของวันที่เลือกเรียงตามเวลา และ to-do ของวันนั้นใต้ลิสต์ ถ้ามี duo group โชว์ป้าย "N days together" กับการ์ดวันสำคัญที่ใกล้ที่สุด

- ปฏิทินโชว์ทุกอย่างแยกสี: นัดส่วนตัว (Mine ฟ้า), แต่ละ group มีสีของตัวเอง (เลือกจากชุดสี pastel), วันสำคัญ/วันเกิด (Special ทอง) เปิด/ปิดแต่ละสีได้
- 1 วันโชว์จุดสูงสุด 3 สี; นัดหลายวันโชว์เป็นแถบต่อกัน; วันเกิดและวันสำคัญโชว์เป็นไอคอนเล็ก ไม่นับเป็นนัด
- คำนวณวันตาม timezone ของผู้ใช้ (ดู Timezone)

**Special days** — ชื่อ + วันที่ + repeat (yearly / monthly / once) มี 3 ชนิด: anniversary (ใน duo group มี "Count days since" และตั้งเป็น primary ได้ 1 อันสำหรับป้าย days together), birthday (วันเกิดเพื่อน ใส่เองเป็นของตัวเองคนเดียว ไม่ดึงอัตโนมัติ) และ other โชว์บนปฏิทินเป็นสีทอง เป็นแค่วันข้อมูล ไม่ใช่นัด ไม่มี RSVP วันที่ 31 ที่ repeat รายเดือน ในเดือนที่มีไม่ถึงให้เลื่อนเป็นวันสุดท้ายของเดือน

**Memories** — กด Mark as done บน item ใน Together → ใส่วันที่ไป (บังคับ), เขียนสั้นๆ, แนบรูป → item ย้ายไปหน้า Memories แสดงเป็นโพลารอยด์ (รูปแรกเป็นปก) กดดูรายละเอียด/แก้/ลบได้ และ Undo done ย้ายกลับ Together ได้ นัดที่มีรูปของ group (ดู Event photos) ก็โผล่ในหน้านี้เป็นโพลารอยด์เหมือนกัน

**History** — เฉพาะ duo group: log ทุกการเพิ่ม/แก้/ลบ/ย้าย/done ของ Together, Memories และนัดของ group (ของ private และนัด Hidden ไม่เข้า log ที่อีกฝ่ายเห็น) การแก้โชว์ค่าเก่า → ใหม่ ของที่ลบเป็น soft delete กด Restore ได้ 30 วัน

**Categories** — ต่อ user และต่อ group เริ่มต้น 5 อัน (Eat, Travel, Movie, Activity, Surprise) เพิ่ม/เปลี่ยนชื่อ/เปลี่ยนสี/เรียง/ลบได้ (ลบแล้วรายการในหมวดนั้นกลายเป็นไม่มีหมวด) นัดใน group ใช้หมวดของ group นั้น นัดส่วนตัวใช้หมวดของเจ้าของ

## Screens and flows

ดีไซน์อยู่บน [Wanwan — App Screens](https://claude.ai/artifact/63WBne4PF1maYj6rsKHFfv) (85 artboards, mobile 390×844) แบ่งเป็น 9 กลุ่ม: Start & system states, Today/calendar/to-do/events, Plans, Groups/invites/My person, Money, Settings, Wishlist & memories, Duo only และตัวทดลองสีเก่า (HomeDark, HomeSoft ไม่ใช้) รายการหน้าและ route ที่เสนออยู่ใน `docs/SCREENS.md` ของ repo

**Flows**

1. Onboarding: Sign up → Recovery code → Welcome → Today (คู่มือติดตั้ง PWA และหน้าขอสิทธิ์แจ้งเตือนตามมา); ถ้ามาจากลิงก์เชิญ: Join preview → Login/Sign up → กลับ Join → เข้า group
2. สร้างนัด: ปุ่ม + → Add event (เลือก group / Hidden / Repeat / Reminder) → กลับหน้าเดิม
3. นัดกับเพื่อน: Add event → Find a date → เพื่อนโหวต (เห็น Busy) → Pick this date → RSVP → คอมเมนต์
4. ชวนเข้ากลุ่ม: Groups → New group → Invite (ลิงก์ + QR + อายุ) → เพื่อนกดลิงก์หรือสแกน QR → Join
5. หารเงิน: Event detail → Add expense → Group → Settlement summary → Pay (QR) → Mark transferred → ผู้รับ Confirm
6. To-do: Home (Today) → พิมพ์เร็ว → ติ๊ก; วันถัดไปของที่ยังไม่เสร็จเลื่อนมาเอง
7. รูป: Event detail → Add photos (ไม่เกิน 10 รูปของเรา) → Memories
8. Wishlist: เพิ่มของ → Mark as done → Memories · ชวนกัน (Do it together) · ลบ / กู้คืน (Delete confirm → History → Restore)
9. ลืมรหัส: Login → Forgot → กรอก recovery code → ตั้งรหัสใหม่ → Login
10. Settings: Home (รูปโปรไฟล์) → Settings → Profile / Timezone / Hide new events by default / Notifications (เปิดปิดแยกตามชนิด) / Payment profile (พร้อมเพย์) / Categories / Special days / Change password / Recovery code / Delete account / Groups (Leave) / Log out
11. Plans: Today → Plans → New plan (ชื่อ + ช่วงวัน + task แต่ละอันกับวันในสัปดาห์) → Preview → Apply → to-do ขึ้นในแต่ละวัน; แก้แพลน → Preview → Apply

**Navigation (ยืนยันแล้ว)** — แท็บล่าง 4 อันเท่ากันทุกคน: Home (ปฏิทิน + Today) · Groups · Wishlist · Memories แท็บ Wishlist เปิดรายการของตัวเอง (ใช้คนเดียวได้) และถ้ามี Duo จะเปิดรายการที่แชร์ (Together · Mine · ชื่อคู่) History เข้าจากหน้า My person (Duo) Settings เข้าจากรูปโปรไฟล์บน Home

**หน้าที่ยังไม่ได้ออกแบบ ให้ประกอบจาก component ที่มี:** Memory detail, แก้/ลบวันสำคัญ, Export, loading skeleton

บนจอกว้าง (desktop/tablet) แสดงเป็นคอลัมน์กลางจอ กว้างไม่เกิน 480px

## Design system

สีทั้งหมดอยู่ในหัวข้อ สีแอป (Color tokens) ด้านล่าง ห้าม hard-code สีใน component ไม่มีเงา (box-shadow) ยกเว้นวงแหวน "วันนี้" บนปฏิทิน

**Type**

| บทบาท | Font (Latin + Thai fallback) | ขนาด |
| --- | --- | --- |
| Page title | Fredoka 600 + Mitr 500 | 32px (หน้าย่อย 22–26px) |
| Card title | Nunito 800 + Noto Sans Thai 700 | 16px |
| Body | Nunito 600 + Noto Sans Thai 400 | 14–15px |
| Meta / label | Nunito 700–800 + Noto Sans Thai | 12–13px (ต่ำสุด 12px) |
| Polaroid caption | Caveat 700 + Itim | 19px |

**Shape & spacing** — radius: card 22, input 14, button 18, chip 999, icon button 14; spacing scale 4/8/12/16/22; page padding 22px; touch target ≥ 44px; bottom nav 88px

**Mascots** — 32 ภาพ PNG พื้นโปร่งใส เก็บที่ `public/mascots/` (ไฟล์ตั้งต้นอยู่ใน `design/images/`): มาสคอตตามหน้าจอ (M01–M18), ภาพคู่ (G01–G03), onboarding (O01–O03), avatar (A01–A06), ไอคอนแอป (I01–I02) เป็นภาพตกแต่ง (`alt=""`) ด้านยาวราว 350–480 px ถ้าจะรองรับจอ 3x ต้องสร้างใหม่

**Icons** — stroke icons 2px (เช่น Lucide) ไม่ใช้ emoji เป็นไอคอน

## Architecture and hosting

> **เปลี่ยน 2026-12-23:** hosting หลักคือ Vercel + Neon (ดูหัวข้อ Hosting และการย้ายที่) หัวข้อนี้และ Operations ที่พูดถึงคอมที่บ้านเป็นทางเลือกสำรองแบบ self-host

แบบ self-host: แอปทั้งหมดรันบนคอม Linux ที่บ้านเครื่องเดียว เปิดสู่อินเทอร์เน็ตผ่าน Cloudflare Tunnel (cloudflared ต่อออกไปหา Cloudflare) ไม่ต้องเปิด port บนเราเตอร์

*Diagram: No port opens on the home router: all traffic enters through the tunnel (architecture · home server behind Cloudflare Tunnel)*

| ชั้น | เลือกใช้ | เวอร์ชัน (เช็ก 29 พ.ย. 2026) |
| --- | --- | --- |
| Frontend + API | Next.js (App Router) | 16.x (Active LTS) |
| Runtime | Node.js, docker image `node:26-slim` | 26 LTS (support ถึง เม.ย. 2029) |
| Language | TypeScript | 6.x — 7.0 ยังไม่มี API ให้ ESLint/เครื่องมือ build ใช้ |
| Styling | Tailwind CSS ดึงค่าจาก design tokens | 4.x |
| Validation | Zod | 4.x |
| Database | PostgreSQL, image `postgres:18`, mount volume ที่ `/var/lib/postgresql` (ไม่ใช่ `/data` แบบเวอร์ชันเก่า) | 18 |
| ORM | Drizzle ORM + drizzle-kit | 0.45.x stable (v1 ยังเป็น RC) — ใช้ core query builder เพื่อย้ายไป v1 ง่าย |
| Jobs | pg-boss (คิวใน Postgres ไม่ต้องมี Redis) | 12.x |
| Password hashing | argon2 (argon2id) | latest |
| Images | sharp: JPEG/PNG/WebP → WebP, ลบ EXIF, thumbnail | latest — prebuilt อ่าน HEIC ไม่ได้ |
| Push | web-push (VAPID) + service worker | latest |
| Email | Resend (ภายหลัง ไม่อยู่ใน v1) | free: 3,000 ฉบับ/เดือน, 100/วัน |
| Hosting | docker compose: app, postgres, cloudflared | — |
| Domain | Cloudflare DNS | ยังไม่มี ซื้อก่อน milestone Go live (ระหว่างนี้ใช้ localhost/LAN) |
| QR code | qrcode — สร้าง QR ของลิงก์เชิญและ QR พร้อมเพย์ ในเครื่อง ไม่มีค่าใช้จ่าย | เช็กเวอร์ชันตอนติดตั้ง |
| PromptPay payload | promptpay-qr — ประกอบข้อความมาตรฐาน EMVCo พร้อมยอดเงิน ใช้ได้เฉพาะ THB | เช็กเวอร์ชันตอนติดตั้ง |
| Recurrence | ไลบรารี RRULE ขยายนัดซ้ำ (ยังไม่ได้เลือก เช็กก่อนเริ่ม milestone Calendar) | — |
| FX rates | แหล่งอัตราแลกเปลี่ยนที่ใช้ฟรี + cache รายวันใน DB (ตาราง fx\_rates) | ค่าสมมติ: ยังไม่เลือกแหล่ง เขียนให้เปลี่ยนแหล่งได้ที่จุดเดียว และผู้ใช้แก้เลขเองได้เสมอ |

**รูปจาก iPhone:** ช่องเลือกรูปใช้ `accept="image/jpeg,image/png,image/webp"` (ไม่ใส่ `image/*` หรือ `image/heic`) Safari จะแปลง HEIC เป็น JPEG ให้ก่อนอัปโหลด ฝั่ง server ปฏิเสธ HEIC ที่หลุดมาด้วยข้อความที่เข้าใจง่าย

ถ้าคอมที่บ้านดับ แอปจะใช้ไม่ได้จนกว่าจะเปิดใหม่ ตั้ง BIOS ให้เปิดเครื่องเองเมื่อไฟกลับมา และ compose ใช้ `restart: unless-stopped`

## Data model

PostgreSQL 18 ผ่าน Drizzle ORM ทุก id เป็น UUID v7, เวลาเป็น `timestamptz` นัดที่มีเวลาเก็บเป็นจุดเวลา (`starts_at`, `ends_at`) พร้อม `tz` (IANA) ของคนสร้าง ส่วน All day, วันเกิด, วันสำคัญ และ to-do เก็บเป็น `date` ล้วน เงินเก็บเป็นจำนวนเต็มหน่วยย่อย (satang/cent) พร้อมรหัสสกุลเงิน ไม่ใช้ float

| Table | Key columns | Notes |
| --- | --- | --- |
| users | username (ตัวพิมพ์เล็ก, unique), password\_hash, nickname, email?, email\_verified\_at?, recovery\_code\_hash, avatar\_path?, timezone, hide\_by\_default (default false), push\_enabled, promptpay\_type? (mobile · ewallet), promptpay\_value? | username 3–20 ตัว a–z 0–9 \_; ไม่รับเลขบัตรประชาชนเป็นพร้อมเพย์ |
| sessions | id (sha256 ของ token), user\_id, expires\_at, last\_used\_at, user\_agent | cookie httpOnly; อายุ 30 วัน ต่ออายุเมื่อใช้ |
| groups | kind (duo · friends), name, owner\_id, base\_currency (default THB), primary\_special\_day\_id?, status (active · archived), archived\_at?, purge\_after?, storage\_bytes | duo ≤ 2 คน, friends ≤ 20 คน |
| group\_members | group\_id, user\_id, role (owner · member), color?, partner\_nickname? (เฉพาะ duo), joined\_at, left\_at? | เก็บประวัติ ใช้เช็กสิทธิ์อ่าน archive; owner ได้ 1 คนต่อ group |
| group\_invites | token\_hash, group\_id, created\_by, expires\_at?, max\_uses? (duo = 1), used\_count, revoked\_at? | token สุ่ม 128 bit เก็บเฉพาะ hash; ลิงก์คือ /join/token |
| categories | group\_id? · user\_id?, name, color, sort | อย่างใดอย่างหนึ่งเท่านั้น (CHECK) |
| events | owner\_id, created\_by?, group\_id?, title, all\_day, start\_date?, end\_date?, starts\_at?, ends\_at?, tz?, place?, link?, note?, category\_id?, hidden, rrule?, rrule\_until?, reminder\_minutes (int\[\]), status (scheduled · polling), deleted\_at? | group\_id ว่าง = นัดส่วนตัว; polling = ยังไม่มีเวลา |
| event\_rsvps | event\_id, user\_id, status (going · maybe · not\_going), updated\_at | unique (event\_id, user\_id) |
| event\_poll\_options | event\_id, all\_day, start\_date?, end\_date?, starts\_at?, ends\_at?, tz?, picked | 2–10 ตัวเลือกต่อนัด; all day เก็บเป็น date (CHECK) |
| event\_poll\_votes | option\_id, user\_id | มีแถว = ว่าง |
| event\_comments | event\_id, user\_id, body, created\_at, deleted\_at? | ≤ 1,000 ตัวอักษร |
| event\_itinerary\_items | event\_id, day\_offset (0 = วันแรกของนัด), start\_time?, title, place?, link?, note?, created\_by, updated\_at | ลบตามนัด; ≤ 100 รายการต่อนัด |
| expenses | event\_id, group\_id, paid\_by, title, amount\_minor, currency, fx\_rate\_to\_base, fx\_source (auto · manual), base\_amount\_minor, split\_mode (equal · custom), receipt\_photo\_id?, created\_by, deleted\_at? | เก็บทั้งยอดเดิมและยอดหลังแปลง |
| expense\_shares | expense\_id, user\_id, share\_minor | ผลรวม = amount\_minor (ตรวจใน transaction) |
| settlements | group\_id, from\_user, to\_user, amount\_minor, method (promptpay · cash), status (pending · transferred · confirmed), transferred\_at?, confirmed\_at? | ยอดสุทธิคำนวณจาก expenses − settlements ที่ confirmed |
| fx\_rates | date, base, quote, rate, source | cache รายวัน |
| todos | user\_id, date, title, detail?, done\_at?, sort, carried\_days, plan\_id?, plan\_task\_id?, plan\_date?, plan\_source?, detached | เลื่อนวันเมื่อเปิด Today (ไม่มี job) |
| wishes | group\_id? (duo), owner\_id, list (together · personal), visibility (private · shared), title, category\_id?, start\_date?, start\_time?, end\_date?, end\_time?, all\_day, place?, link?, note?, status (open · done), done\_on?, done\_note?, copied\_from\_id?, created\_by, updated\_by, deleted\_at?, deleted\_by? | Wishlist; group\_id ว่าง = ส่วนตัว (ไม่มี list/visibility); list ใช้เฉพาะ Duo; list=together ไม่มี visibility |
| special\_days | group\_id? · owner\_id?, kind (anniversary · birthday · other), name, date, repeat (yearly · monthly · once), count\_since, created\_by | anniversary ผูก duo group; birthday ผูกกับเจ้าของคนเดียว |
| photos | event\_id? · item\_id?, uploaded\_by, path, width, height, bytes, sort | ผูกได้อย่างใดอย่างหนึ่ง; นัด ≤ 10 รูปต่อคน; webp + thumbnail 480px |
| activity\_log | group\_id, actor\_id, entity (item · event · memory), entity\_id, action, diff (jsonb), created\_at | เฉพาะ duo group; action: create, update, delete, restore, move\_in, done, undone, photo\_add, photo\_remove |
| notification\_prefs | user\_id, kind, enabled | ไม่มีแถว = เปิด |
| reminders\_sent | event\_id, user\_id, occurrence\_start, minutes\_before, sent\_at | unique กันส่งซ้ำ |
| push\_subscriptions | user\_id, endpoint (unique), p256dh, auth, last\_ok\_at | ลบเมื่อ push ตอบ 404/410 |
| rate\_limits | key, count, window\_start | key เช่น login:ip, login:username |
| exports | group\_id?, user\_id, path, expires\_at | zip ลบอัตโนมัติหลัง 7 วัน |
| plans | user\_id, title, color?, start\_date, end\_date, status (active · archived), mode (same · day\_by\_day), day\_weekdays | ส่วนตัว; ช่วงวัน ≤ 366 วัน |
| plan\_skips | plan\_id, source (task · day), plan\_task\_id?, date | to-do ของแพลนที่ถูกลบเอง |
| plan\_tasks | plan\_id, title, detail?, mode (daily · weekdays · dates), weekdays (smallint\[\])?, dates (date\[\])?, sort | Apply จะสร้าง todos จาก task เหล่านี้ |
| auth\_identities | user\_id, provider, provider\_user\_id, email | สำหรับ Google sign-in (milestone 9) สร้างตารางไว้ก่อน ผูกหลัง login เท่านั้น ไม่ผูกอัตโนมัติจากอีเมล |
| plan\_days | plan\_id, date, detail | ข้อความรายวันของแพลนโหมด Day by day แสดงใต้ชื่อ to-do |

**Invariants**

- event ที่ all\_day ใช้ start\_date/end\_date; ไม่ใช่ all\_day ใช้ starts\_at/ends\_at + tz; status=polling ไม่มีเวลา; จบไม่ก่อนเริ่ม (CHECK constraint)
- item list=personal ต้องมี visibility; list=together ต้องมี group\_id ชนิด duo และ group ต้อง active
- Busy: ฟังก์ชันที่คืนช่วงเวลาอย่างเดียว (ไม่มี title/place/group) และต้องตัดนัด hidden ออกทุกครั้ง มี test ครอบสองข้อนี้
- รูปของนัด ≤ 10 ต่อ (event, user) ตรวจใน transaction เมื่ออัป
- "New" badge = item ใน Together ที่ created\_by ≠ เรา และ created\_at > users.together\_seen\_at (เพิ่ม column นี้ใน users ตอนทำ milestone Wishlist)
- Soft delete ทุก item/event/expense/comment; job รายวันลบจริงเมื่อ deleted\_at เกิน 30 วัน (รวมไฟล์รูป)
- activity\_log ไม่บันทึกการเปลี่ยนแปลงของของ private และนัด Hidden

## API

REST ผ่าน Next.js Route Handlers ที่ `/api/*` (JSON, validate ด้วย Zod) ทุก route ยกเว้นกลุ่ม auth และ preview ของลิงก์เชิญ ต้องมี session; ทุก query ผ่าน helper `scope(user)` ที่ใส่เงื่อนไข group + visibility + hidden ให้เสมอ เขียน query เองโดยไม่ผ่าน helper ไม่ได้

| Method & path | ทำอะไร | สิทธิ์ |
| --- | --- | --- |
| POST /api/auth/signup | สมัคร + คืน recovery code ครั้งเดียว | public + Turnstile |
| POST /api/auth/login · logout | เข้า/ออก | public + Turnstile + rate limit |
| POST /api/auth/recover | ตั้งรหัสใหม่ด้วย recovery code (v1 ไม่มีส่งลิงก์ทางอีเมล) | public + rate limit |
| GET · PATCH /api/me | โปรไฟล์, timezone, hide\_by\_default, พร้อมเพย์, รหัส, email, ออก recovery code ใหม่ | ตัวเอง |
| GET · PUT /api/me/notification-prefs | เปิด/ปิดแจ้งเตือนแยกตามชนิด | ตัวเอง |
| GET · POST /api/groups | รายการ group ของเรา · สร้าง group | ตัวเอง |
| GET · PATCH · DELETE /api/groups/:id | ดู · แก้ชื่อ/สี/สกุลหลัก · ลบ (ไป archived) | สมาชิก · เจ้าของ |
| POST /api/groups/:id/invites · DELETE /api/invites/:id | สร้างลิงก์ (คืน URL ครั้งเดียว) · เพิกถอน | เจ้าของ |
| GET · POST /api/join/:token | preview (ชื่อ group, ผู้เชิญ, จำนวนสมาชิก) · เข้าร่วม | GET public + rate limit · POST ต้องล็อกอิน |
| POST /api/groups/:id/leave | ออกจาก group (โอน owner อัตโนมัติถ้าเป็นเจ้าของ) | สมาชิก |
| GET /api/events?from=&to=&group= | ปฏิทิน (ขยายนัดซ้ำในช่วงที่ขอ) | ผ่าน scope |
| POST · PATCH · DELETE /api/events/:id | สร้าง / แก้ / soft delete (นัดซ้ำ: ลบครั้งนี้หรือทั้งชุด) | friends: คนสร้างหรือผู้รับโอน · duo: ทั้งคู่ · ส่วนตัว: เจ้าของ |
| PUT /api/events/:id/rsvp | ตอบ going / maybe / not\_going | สมาชิก group |
| POST /api/events (มี pollOptions) · PUT /api/polls/:id/votes · POST /api/polls/:id/pick | สร้างนัดพร้อม poll · โหวต · เลือกวัน | สมาชิก · สมาชิก · คนสร้าง |
| GET · POST /api/events/:id/comments · DELETE /api/comments/:id | คอมเมนต์ | สมาชิก · ลบได้เฉพาะของตัวเอง |
| GET · POST /api/events/:id/itinerary · PATCH · DELETE /api/itinerary/:id | ดู / เพิ่ม / แก้ / ลบกำหนดการ (PATCH ส่ง updatedAt) | ดู: คนที่เห็นรายละเอียดนัด · แก้: สมาชิก group หรือเจ้าของนัดส่วนตัว |
| POST · PATCH · DELETE /api/events/:id/expenses | เพิ่ม / แก้ / ลบค่าใช้จ่าย | คนสร้างรายการ |
| GET /api/groups/:id/settlement | สรุปยอดสุทธิ + ใครจ่ายใคร (คำนวณตอนเรียก) | สมาชิก group |
| POST /api/settlements · POST /api/settlements/:id/transferred · /confirm | สร้างรายการโอน · ผู้จ่ายกดโอนแล้ว · ผู้รับยืนยัน | ผู้จ่าย · ผู้จ่าย · ผู้รับ |
| GET /api/settlements/:id/qr | payload QR พร้อมเพย์ (สร้างรูปฝั่ง client) | ผู้จ่ายรายการนั้น |
| GET /api/fx?base=&quote=&date= | อัตราแลกเปลี่ยนจาก cache | ล็อกอิน |
| GET · POST · PATCH · DELETE /api/todos | to-do รายวัน; GET ?date=วันนี้ จะเลื่อนของค้างมาวันนี้ก่อนคืนผล | ตัวเอง |
| GET /api/wishes?list=&group= · POST · PATCH · DELETE /api/wishes/:id | Wishlist สร้าง / แก้ / soft delete | Together: ทั้งคู่ · personal: เจ้าของ |
| POST /api/wishes/:id/move · join · done · undone · restore | ย้ายไป Together · คัดลอก item shared ของแฟน · ทำเสร็จ / ยกเลิก / กู้คืน | ตามชนิด item (duo group) |
| POST · DELETE /api/events/:id/photos · /api/wishes/:id/photos | อัป/ลบรูป (multipart) นัดได้สูงสุด 10 รูปต่อคน | สมาชิก · ลบได้เฉพาะรูปของตัวเอง |
| GET /api/files/:photoId | ส่งไฟล์รูป (เช็กสิทธิ์ก่อนส่งทุกครั้ง) | ผ่าน scope |
| CRUD /api/categories · /api/special-days | จัดการหมวดและวันสำคัญ/วันเกิด | เจ้าของ / สมาชิก duo |
| GET /api/history?group= | activity log 30 วันล่าสุด (cursor) | สมาชิก duo group |
| POST · DELETE /api/push/subscribe | ลงทะเบียน web push | ตัวเอง |
| POST /api/export | สร้าง zip (JSON + รูป) แล้วคืนลิงก์ดาวน์โหลด | สมาชิก group (รวม archive) |
| GET · POST /api/plans · GET · PATCH · DELETE /api/plans/:id | จัดการแพลนและ task (DELETE รับ keep\_todos=true/false) | เจ้าของ |
| POST /api/plans/:id/preview · POST /api/plans/:id/apply | คำนวณว่า to-do จะสร้าง/เปลี่ยน/ลบกี่รายการ (preview ไม่เขียน DB) · ใช้การเปลี่ยนแปลงจริงใน transaction เดียว | เจ้าของ |

- ของที่ไม่มีสิทธิ์เห็นตอบ 404 (ไม่ใช่ 403) จะได้ไม่บอกว่ามี item private หรือนัด Hidden อยู่
- ทุก write เช็ก Origin header (CSRF) และใช้ `updated_at` กันการแก้ทับกัน (ตอบ 409 ถ้าอีกคนแก้ก่อน)
- หน้าเว็บดึงข้อมูลใหม่ตอนเปิดแอป/สลับกลับมาที่แท็บ (refetch on focus) ไม่ต้องมี realtime ใน v1
- ยอดเงิน QR และยอดสุทธิคำนวณฝั่ง server ทุกครั้ง ไม่เชื่อตัวเลขที่ client ส่งมา

## Auth and security

Auth เขียนเองแบบ session cookie ไม่ใช้ JWT แอปเปิดสาธารณะผ่าน Cloudflare เลยต้องกันบอทและการเดารหัสตั้งแต่ v1

- **Password:** อย่างน้อย 8 ตัวอักษร, hash ด้วย argon2id (แพ็กเกจ argon2); มีปุ่มรูปตากดดูรหัสได้
- **Session:** token สุ่ม 32 bytes ใน cookie `HttpOnly; Secure; SameSite=Lax`, เก็บเฉพาะ sha256 ใน DB, อายุ 30 วันต่ออายุเมื่อใช้; เปลี่ยนรหัส = ลบทุก session อื่น
- **Recovery code:** 8 คำภาษาอังกฤษสุ่มจาก wordlist \~2,000 คำ (ประมาณ 88 bits), เก็บเป็น argon2 hash, ใช้แล้วออกชุดใหม่ทันที
- **Reset by email:** ยังไม่อยู่ใน v1 (กู้บัญชีด้วย recovery code อย่างเดียว) เมื่อเพิ่มภายหลังใช้ Resend (free 3,000 ฉบับ/เดือน, 100/วัน) token ใช้ได้ครั้งเดียว อายุ 30 นาที และอีเมลต้องกดยืนยันก่อนใช้รีเซ็ต
- **Cloudflare Turnstile:** หน้า Sign up, Login, Forgot (เช็ก token ฝั่ง server ทุกครั้ง)
- **Rate limits:** login ผิด 5 ครั้งต่อ username → พัก 5 นาที; 20 ครั้ง/ชม. ต่อ IP; forgot 3 ครั้ง/ชม.; ลิงก์ join ผิด 10 ครั้ง/ชม. ต่อ IP; upload 60 รูป/ชม.
- **Privacy:** กรองสิทธิ์ group + visibility + Hidden ที่ server ทุก query (Busy ส่งเป็นช่วงเวลาล้วน ไม่มีชื่อนัด); รูปส่งผ่าน route ที่เช็กสิทธิ์ (ไม่มี URL สาธารณะ); ลบ EXIF/GPS ออกจากรูปตอนอัป
- **Invite links:** token สุ่ม 128 bit ใน URL เก็บเฉพาะ sha256 ใน DB (เห็น URL เต็มได้ครั้งเดียวตอนสร้าง หากหายให้สร้างใหม่), หมดอายุ/ถูกเพิกถอน/ใช้ครบแล้วตอบหน้าอธิบายเดียวกันหมด (ไม่บอกว่ามี group นั้นไหม) หน้า preview โชว์ชื่อ group และชื่อผู้เชิญเท่านั้น
- **Payments:** แอปไม่แตะเงินจริง ไม่เก็บเลขบัญชีธนาคาร เก็บเฉพาะเบอร์มือถือหรือ e-Wallet ID ที่ผู้ใช้ใส่เองเพื่อรับเงิน ไม่รับเลขบัตรประชาชน และส่งให้เฉพาะผู้จ่ายที่มียอดค้างกับผู้รับคนนั้น
- **Headers:** CSP (อนุญาต Turnstile เท่านั้น ฟอนต์ทั้งหมด self-host ผ่าน @fontsource), HSTS, X-Content-Type-Options, Referrer-Policy strict-origin
- **Input:** Zod ทุก route, ตัด HTML ออกจากข้อความ (แสดงเป็น text เสมอ), link ต้องเป็น http/https
- **Google sign-in:** ยังไม่อยู่ใน v1 (milestone 9) ผูกหลังล็อกอินเท่านั้น ไม่ผูกอัตโนมัติจากอีเมลที่ตรงกัน ใช้ตาราง `auth_identities`

## Notifications

Web Push (VAPID) ผ่าน service worker ของ PWA เปิด/ปิดแยกตามชนิดได้ใน Settings (ค่าเริ่มต้นเปิดทั้งหมด) และมีแจ้งเตือนก่อนถึงนัดตามที่ตั้งในแต่ละนัด

| ชนิด (เปิด/ปิดได้) | ข้อความตัวอย่าง | กดแล้วไป |
| --- | --- | --- |
| ก่อนถึงนัด (reminder) | Sunday brunch · in 1 hour | Event detail |
| นัดใหม่ใน group | Pim added "Sunday brunch" in Weekend crew | Event detail |
| เปลี่ยนเวลา/ยกเลิกนัด (ถึงคนที่ตอบ Going/Maybe) | Pim moved "Sunday brunch" to 11:00 | Event detail |
| มีคนตอบ RSVP (ถึงคนสร้างนัด) | Ning is going to "Sunday brunch" | Event detail |
| คอมเมนต์ใหม่ | Ploy commented on "Sunday brunch" | Event detail (คอมเมนต์) |
| โหวตหาวัน: เปิดโหวต / เลือกวันแล้ว | Pim picked Sat 14 Feb for "Beach trip" | Event detail |
| ค่าใช้จ่ายที่เกี่ยวกับเรา | Pim added "Dinner" · you owe ฿320 | Expenses |
| มีคนกดโอนแล้ว (ถึงผู้รับ) / ผู้รับยืนยันแล้ว (ถึงผู้จ่าย) | Ning marked ฿320 as transferred · Pim confirmed your ฿320 | Settlement |
| สมาชิกเข้าร่วม/ออก group (ถึงเจ้าของ) | Ning joined Weekend crew | Group detail |
| duo: เพิ่ม/ลบของใน Together, บันทึก memory, Do it together | Mew added "กินหมูกระทะร้านเปิดใหม่" · Mew saved a new memory | Item detail · Memories |
| group ถูกลบ / unpair | Mew unpaired. Shared data is read-only for 30 days | Settings |

- แก้รายละเอียดเล็กน้อยไม่แจ้ง กันแจ้งถี่เกิน; หลาย event ใน 2 นาทีรวมเป็นอันเดียว (เช่น "Pim added 3 events") ด้วย tag ต่อ group
- นัด Hidden ไม่ส่งแจ้งให้ใครนอกจากเจ้าของ (กันเป็นการเปิดเผย เช่น นัดเซอร์ไพรส์)
- Reminder: job ทุกนาทีขยายนัดที่เริ่มภายใน 24 ชม.ข้างหน้า (รวมนัดซ้ำ) แล้วส่งให้ผู้สร้าง + คนที่ตอบ Going/Maybe (duo group: ทั้งคู่) กันส่งซ้ำด้วยตาราง reminders\_sent
- ส่งจาก job queue ใน Postgres (pg-boss) ไม่บล็อก request
- **iOS:** push ใช้ได้เมื่อ Add to Home Screen แล้ว (iOS 16.4+) → ตรวจ `display-mode: standalone`; ถ้าเปิดใน Safari ให้โชว์หน้า Install on iPhone ก่อนถาม permission
- ขอ permission หลังผู้ใช้กดปุ่มในหน้า Notifications ask เท่านั้น ไม่เด้งเองตอนเปิดแอป; ปิดได้ใน Settings ทั้งแบบรวมและแยกชนิด

## Limits and defaults

ค่าทั้งหมดอยู่ใน `config.ts` แก้ได้ผ่าน env var

| ค่า | Default |
| --- | --- |
| ขนาดรูปต่อไฟล์ตอนอัป | ย่อฝั่งเครื่องก่อนอัป (ด้านยาวราว 2,000 px, JPEG ราว 0.85) ไฟล์ดิบสูงสุด 25 MB (JPEG, PNG, WebP; HEIC จาก iPhone ถูกแปลงเป็น JPEG ตอนเลือกรูป) |
| รูปหลังบีบอัด | WebP, ด้านยาวสุด 2,048px + thumbnail 480px |
| รูปต่อนัดต่อคน | 10 |
| รูปต่อ memory (wish ของ duo) | 10 |
| พื้นที่ต่อ group | 2 GB |
| สมาชิกต่อ group | duo 2 · friends 20 |
| group ต่อ user | 20 |
| Title / Note / Comment | 120 / 2,000 / 1,000 ตัวอักษร |
| Itinerary ต่อนัด | 100 รายการ (เสนอ) |
| ตัวเลือกโหวตต่อนัด | 2–10 |
| Reminder ต่อนัด | 3 |
| To-do ต่อวัน | 100 (เสนอ) |
| Categories ต่อ user / group | 20 |
| Special days ต่อ user / group | 50 |
| อายุลิงก์เชิญ | เลือก 1 / 7 / 30 วัน (ค่าเริ่มต้นเสนอ 7 วัน); duo group 24 ชม. ใช้ได้ครั้งเดียว |
| Soft delete / History | 30 วัน |
| Group archive | 30 วัน |
| Export zip | ดาวน์โหลดได้ 7 วัน |
| Session | 30 วัน (rolling) |
| Timezone เริ่มต้น | ตามเครื่อง (สำรอง Asia/Bangkok) |
| สกุลเงินหลักของ group | THB |
| อัตราแลกเปลี่ยน | cache รายวัน; แก้เลขรายการได้; แหล่งข้อมูลเป็นค่าสมมติ ยังไม่เลือกบริการ |
| รูปแบบเวลา | 24 ชม. (19:00), ปี ค.ศ. |
| Plans active ต่อ user · task ต่อแพลน · to-do ที่แพลนสร้างต่อแพลน | 20 · 30 · 1,000 (เสนอ) |

## Leaving groups and data lifecycle

การลบ group ไม่ลบข้อมูลทันที: duo group ที่ unpair และ friends group ที่เจ้าของลบจะเป็น archived (อ่านอย่างเดียว) 30 วัน แล้วค่อยลบถาวร ส่วนการที่สมาชิกคนหนึ่งออกจาก friends group ไม่ทำให้ group ถูก archive

1. ผู้ใช้พิมพ์ `UNPAIR` (duo) หรือชื่อ group (ลบ friends group ได้เฉพาะเจ้าของ) ยืนยัน มีปุ่ม Export ก่อนในหน้าเดียวกัน
2. group.status = archived, purge\_after = วันนี้ + 30 วัน; group\_members.left\_at ทุกคน
3. ของส่วนตัวของแต่ละคน (นัดส่วนตัว, to-do, Wishlist, วันเกิด) ไม่กระทบ ใช้ต่อได้ปกติ; ของที่ผูกกับ group (นัดใน group, Together, memories, ค่าใช้จ่าย, รูปของนัด) เป็น read-only
4. สมาชิกคนอื่นได้ push notification
5. ระหว่าง 30 วัน: ทุกคนเปิดดู archive และ export ได้จาก Settings; friends: เจ้าของกู้คืนได้; duo: จับคู่คนเดิมใหม่ = group กลับเป็น active ข้อมูลกลับมาครบ จับคนใหม่ได้เลยแต่เป็น group ใหม่
6. ครบ 30 วัน: job ลบ group, นัดใน group, ค่าใช้จ่าย, wishes together, memories, รูป, special days, history ของ group นั้นถาวร

**ออกจาก friends group** — สมาชิกออกเองได้ทุกเมื่อ ถ้ามียอดค้างให้เคลียร์ก่อน (ดู Defaults) นัดที่คนนั้นสร้างโอนให้เจ้าของ group (ชื่อผู้สร้างเดิมยังโชว์) ยกเว้นนัด Hidden ที่ย้ายตามคนที่ออกไปเป็นนัดส่วนตัว เจ้าของ group แก้และลบนัดที่รับโอนได้ แต่ย้ายกลุ่มหรือซ่อนไม่ได้ คอมเมนต์, รูป, ค่าใช้จ่ายที่เคยทำยังอยู่และแสดงชื่อเดิม ส่วน RSVP เก็บไว้แต่ไม่โชว์และไม่นับ (กลับเข้ากลุ่มแล้วคำตอบกลับมา) ออกแล้วไม่เห็น group อีก ถ้าเจ้าของออก สมาชิกที่อยู่มานานสุดเป็นเจ้าของต่อ ถ้าเป็นคนสุดท้าย group จะถูก archive

**Export** — zip ประกอบด้วย `data.json` (นัด, ค่าใช้จ่าย, wishes, memories, special days, categories) + โฟลเดอร์ `photos/` ไม่รวม item private และนัด Hidden ของคนอื่น

**ลบ account** — ทำที่ Settings → Sign-in & recovery → Delete account ต้องกรอกรหัสผ่านและติ๊กยืนยัน ลบไม่ได้ถ้ายังมียอดค้างใน group (ต้องเคลียร์ก่อน) ระบบออกจากทุก group (นัดที่สร้างไว้ใน friends group ยังอยู่ให้กลุ่มตามกฎการออกจากกลุ่ม) ใน My person อีกฝ่ายเก็บของที่แชร์ไว้ 30 วัน แล้วลบ user + ข้อมูลส่วนตัวทั้งหมด (นัดส่วนตัว, to-do, Wishlist, plans) + sessions + push subscriptions ทันที

## Operations

ทุกอย่างรันด้วย `docker compose up -d` บนคอม Linux ที่บ้าน อัปเดตด้วย `git pull && docker compose up -d --build` (migration รันอัตโนมัติตอน container แอป start) อัปเดต dependency อย่างน้อยเดือนละครั้ง เพราะ Next.js ออก security release เป็นรอบประจำ

**Backups**

- บน Vercel + Neon ตอนนี้ backup **รันมือ** ด้วย `deploy/backup.sh` (ยังไม่ได้ตั้งเวลา) ข้อด้านล่างเป็นแผนของแบบ self-host
- ทุกคืน 03:00: `pg_dump` (gzip) + rsync โฟลเดอร์ uploads ไปดิสก์อีกลูก เก็บ 14 วันล่าสุด + 1 ชุดต่อเดือน 6 เดือน
- ทดสอบ restore เดือนละครั้งด้วย script `deploy/restore-check.sh`
- สำเนานอกเครื่อง: ทุกคืนส่งสำเนาเข้ารหัสของ `pg_dump` และ uploads ขึ้นคลาวด์ที่ฟรี (เสนอ Cloudflare R2 ตรวจโควตาและเงื่อนไขก่อนใช้) เข้ารหัสก่อนอัปโหลดเสมอ เก็บ 14 วัน + 1 ชุดต่อเดือน 6 เดือน กันบ้านไฟไหม้หรือเครื่องหาย (ทำใน milestone Go live)

**Jobs (pg-boss)** — ส่ง push, ส่งเมล, ย่อรูป, สร้าง export, เตือนก่อนนัด (ทุกนาที), ดึงอัตราแลกเปลี่ยนรายวัน (เมื่อเลือกแหล่งแล้ว), purge รายวัน (soft delete 30 วัน, archive หมดอายุ, invite/reset/export หมดอายุ)

**Monitoring** — endpoint `/api/health` (DB + disk) + Uptime Kuma หรือ healthchecks.io (free) แจ้งเตือนเมื่อเว็บล่มหรือ backup ไม่รัน; เตือนเมื่อดิสก์เกิน 80%

**Env vars**

| Name | ใช้ทำอะไร |
| --- | --- |
| DATABASE\_URL | Postgres connection |
| APP\_URL | เช่น https://wanwan.example.com (ใช้ในลิงก์เชิญ + CSRF check) ยังไม่มีโดเมนจริง ตอนพัฒนาใช้ http://localhost:3000 หรือ IP ใน LAN |
| SESSION\_SECRET | เซ็น cookie |
| UPLOAD\_DIR | โฟลเดอร์รูป (docker volume) |
| STORAGE\_DRIVER | `disk` (ค่าเริ่มต้น) หรือ `database` สำหรับ host ที่ไม่มีดิสก์ถาวร |
| TURNSTILE\_SITE\_KEY · TURNSTILE\_SECRET | Cloudflare Turnstile |
| (ภายหลัง) RESEND\_API\_KEY · MAIL\_FROM | ส่งเมลรีเซ็ตรหัส |
| VAPID\_PUBLIC\_KEY · VAPID\_PRIVATE\_KEY · VAPID\_SUBJECT | Web Push |
| CLOUDFLARE\_TUNNEL\_TOKEN | container cloudflared |

## Engineering standards

กฎนี้ใช้กับทุก milestone ให้โค้ดมีประสิทธิภาพ ดูแลง่าย และเทสได้ Claude Code ต้องทำตามเสมอ (สรุปเป็นข้อสั่งอยู่ใน `CLAUDE.md`)

**โครงสร้างโค้ด**

- แยกตาม feature: `src/features/<ชื่อ>/` มี `components/`, `server/` (service + repository), `schema.ts` (Zod), `hooks/` และไฟล์เทสอยู่ข้างไฟล์ ของที่ใช้ร่วมกันอยู่ที่ `src/components/ui`, `src/lib`, `src/domain`
- หนึ่งชั้นหนึ่งหน้าที่: route handler หรือ server action บางๆ (รับ input → validate → เรียก service → ตอบ) → service (ตรรกะแอปและสิทธิ์) → repository (Drizzle query เท่านั้น) ห้ามให้ UI เรียก DB ตรง
- ตรรกะล้วนที่ไม่ผูกกับ I/O อยู่ใน `src/domain` เช่น คำนวณ settlement, ขยาย RRULE, หา diff ของ plan, คำนวณ Busy, เลื่อน to-do ค้าง เพื่อให้เทสง่ายและเร็ว
- Server Component เป็นค่าเริ่มต้น ใช้ Client Component เฉพาะส่วนที่ต้องโต้ตอบ และดัน `"use client"` ลงให้ลึกที่สุด

**Component**

- สร้าง UI primitive ครั้งเดียวที่ `src/components/ui` (Button, IconButton, Input, PasswordInput, FormField, Sheet, ConfirmSheet, Card, Chip, Avatar, Segmented, Switch, EmptyState, Toast, Skeleton ฯลฯ) แล้วทุกหน้าประกอบจากตัวเหล่านี้ ห้ามเขียน style ซ้ำเฉพาะหน้า
- component ทำหน้าที่เดียว ถ้ายาวเกินราว 150 บรรทัดหรือมี JSX ซ้ำสองครั้งให้แยก props มี type ชัดเจน
- เข้าถึงได้ทุกตัว: มี label, focus ที่มองเห็น, touch target ≥ 44px, ใช้ HTML ที่มีความหมาย
- ทุกหน้าต้องมี state ครบตามดีไซน์: loading (skeleton), empty, error และปกติ

**ห้าม hardcode**

- สี: ใช้ token เท่านั้น (`check:colors` ต้องผ่าน)
- ตัวเลข ลิมิต ค่าเริ่มต้น: อยู่ใน `config.ts` ที่เดียวตรงกับตาราง Limits และอ่านจาก env เมื่อควรปรับได้
- ข้อความ UI: รวมไว้ที่ `src/copy` ไม่กระจายเป็น string ในหลาย component เพื่อแก้และแปลภายหลังได้
- URL และ path: ใช้ `routes.ts` แบบมี type และ `APP_URL` ห้ามพิมพ์ path หรือโดเมนตรงๆ
- ค่า enum (kind, status, visibility ฯลฯ): ประกาศครั้งเดียวแล้วใช้ร่วมกันทั้ง DB, Zod และ UI
- feature flag (เช่น Google sign-in, อีเมล): อยู่ที่ `flags.ts`
- ห้ามมีตัวเลข ข้อความ หรือสีที่ไม่มีชื่อ

**ประสิทธิภาพ**

- ห้าม N+1: ดึงแบบ batch หรือ join ทุก foreign key และคอลัมน์ที่ใช้กรอง (group\_id, user\_id, starts\_at, date) ต้องมี index และ list ทุกอันแบ่งหน้าด้วย cursor
- หน้า Today ใช้ query ไม่เกินราว 5 ครั้ง ตรวจด้วย query log ตอน dev
- งานที่ต้องสอดคล้องกันหลายขั้นอยู่ใน transaction เดียว
- รูป: ย่อด้วย sharp เก็บ thumbnail โหลดแบบ lazy และระบุขนาดกัน layout shift ไลบรารีหนักที่ใช้นานๆ ครั้ง (ครอปรูป, QR) โหลดด้วย dynamic import
- เป้าที่วัดได้: JS รอบแรกของหน้า Today ไม่เกิน 200 KB (gzip) และ Lighthouse มือถือ Performance, Accessibility, PWA ≥ 90
- cache เฉพาะที่ปลอดภัย (อัตราแลกเปลี่ยน, ไฟล์ static) ห้ามแคชข้อมูลที่ผ่านสิทธิ์ข้ามผู้ใช้ และไม่เพิ่ม optimization ที่ยังไม่ได้วัด

**ดูแลง่าย**

- TypeScript strict ห้าม `any` ใช้ Zod schema เป็นแหล่งเดียวของ type (infer) ไม่เขียน type ซ้ำ
- ใช้ ESLint + Prettier และ pre-commit (lint-staged) ชื่อสื่อความหมาย ฟังก์ชันสั้นและทำอย่างเดียว
- error: ใช้ error type กลางและ map เป็นรหัส HTTP กับข้อความแบบเดียวกันทั้งแอป ห้ามกลืน error log แบบมีโครงสร้าง (pino) ห้าม `console.log` ในโค้ดจริง และห้าม log ข้อมูลส่วนตัว
- migration ไปข้างหน้าอย่างเดียว ไม่แก้ migration เก่าที่ merge แล้ว และมี seed script สำหรับข้อมูลทดลอง
- เพิ่ม dependency เมื่อจำเป็นจริงเท่านั้น และตรวจขนาด ใบอนุญาต การดูแลก่อน
- คอมเมนต์ในโค้ดบอก "ทำไม" ไม่ใช่ "ทำอะไร" การตัดสินใจที่ไม่ชัดบันทึกสั้นๆ ใน `docs/decisions/` และอัปเดต `docs/PROGRESS.md` ทุก milestone

**การทดสอบ**

- Unit (Vitest): ทุกฟังก์ชันใน `src/domain` ต้องมีเทส (เป้า coverage ≥ 90% ของ domain) เขียนเทสก่อนหรือพร้อมโค้ด
- Integration: เทส service และ API กับ Postgres จริง (test database ใน compose) ครอบสิทธิ์และความเป็นส่วนตัวทุกเส้นทาง: Busy ไม่รั่วชื่อนัด, Hidden ไม่นับ, ของ private ตอบ 404, คนนอก group เข้าไม่ได้, ลิงก์เชิญหมดอายุหรือเต็ม
- E2E (Playwright, viewport มือถือ): สมัคร → recovery code → Today, เพิ่มและติ๊ก to-do, สร้างนัด, เชิญและ join group, RSVP, เพิ่มค่าใช้จ่าย → settle (เพิ่มตาม milestone)
- เทสต้องเสถียรและเร็ว: inject เวลา (clock) ไม่เรียก `Date.now()` ตรงๆ ไม่พึ่งลำดับเทสอื่น และไม่เรียกบริการภายนอกจริง
- ทดสอบว่า migration apply บนฐานข้อมูลว่างได้ และตรวจ a11y อัตโนมัติ (axe) ในเทส E2E ของหน้าหลัก
- สคริปต์เดียว `pnpm verify` = lint + typecheck + check:colors + test + build ต้องผ่านก่อนจบทุก milestone และก่อน commit

**Definition of Done ของแต่ละ feature**

1. ตรงสเปกและหน้าจอใน `design/screens` โดยใช้ token และ component กลาง
2. มีเทสตามด้านบน และ `pnpm verify` ผ่าน
3. ไม่มี hardcode (สี ตัวเลข ข้อความ URL)
4. มี loading, empty, error state ใช้งานบนมือถือได้ และ a11y พื้นฐานผ่าน
5. migration และ seed ใช้ได้ และ `docker compose up` จากเครื่องว่างทำงานได้
6. อัปเดต `docs/PROGRESS.md`

## Build plan

แบ่งเป็น 10 milestone แต่ละอันจบแล้วใช้งานได้จริงบนคอมที่บ้าน (ผ่าน localhost หรือวง LAN จนกว่าจะมีโดเมนใน milestone 6) โค้ดเริ่มจากศูนย์ใน repo ใหม่ ทุก milestone ต้องผ่าน Definition of Done ใน Engineering standards

1. **Foundation and accounts** — repo ใหม่, docker compose (app + postgres), design tokens + UI component พื้นฐาน, health check, Drizzle schema ทั้งโมเดล, ตั้งค่าเทส (Vitest, Playwright) และสคริปต์ `verify`, signup, login, session, recovery code, Welcome, Settings พื้นฐาน, หน้า error/not-found/offline
2. **Groups and My person** — สร้าง/ออก/ลบ group, ลิงก์เชิญ + QR + หน้า join, เจ้าของ, My person (เพิ่ม/ลบ/ชื่อเรียก), แท็บ Groups, หน้า group detail
3. **Calendar and to-do** — Today, ปฏิทิน Day/Week/Month, events CRUD (ส่วนตัวและใน group), categories, repeat (ทั้งชุด), วันเกิด/special days, to-do รายวัน + เลื่อนของค้าง, Plans, test ว่าของส่วนตัวไม่หลุด
4. **Events with friends** — RSVP, comments, Busy + Hidden, โหวตหาวัน, สิทธิ์แก้นัด, Itinerary (ทำท้ายสุด)
5. **Notifications** — web push + service worker, job เตือนก่อนนัด, เปิด/ปิดแยกชนิด
6. **Go live** — PWA manifest และคู่มือติดตั้ง, Turnstile จริง, security headers, backup สองชั้น, monitoring, archive/export (ส่วนที่จำเป็นต่อการ deploy คือ Turnstile, security headers, backup และวิธี deploy ดึงมาทำหลัง milestone 3 ที่เหลือทำตามลำดับเดิม โดเมนและ Cloudflare Tunnel ไม่จำเป็นบน Vercel)
7. **Expenses** — ค่าใช้จ่าย, หาร, หลายสกุลเงิน, settlement, QR พร้อมเพย์, โอนแล้ว/ยืนยัน
8. **Wishlist, Memories, photos and Duo extras** — Wishlist ส่วนตัวและที่แชร์, รูปของนัด + ย่อรูป, Memories, History + restore, Special days และวันที่คบกัน
9. **Google sign-in** — ผูกหลัง login เท่านั้น (ต้องมีโดเมนและ OAuth client)
10. **Delete account and polish** — ลบบัญชี, empty state, มาสคอตที่เหลือ, ตรวจ accessibility

**Later (ไม่อยู่ใน v1)** — export นัดไป iCal / Google Calendar, วันหยุดนักขัตฤกษ์ไทย, แก้หรือข้ามเฉพาะครั้งของนัดซ้ำ, แก้ไขตอนออฟไลน์, อีเมลกู้รหัส (Resend), ตรวจเงินโอนอัตโนมัติ (ต้องใช้ API ที่เสียเงิน), ดึงวันเกิดเพื่อนอัตโนมัติ, dark mode, realtime sync, UI ภาษาไทย, สุ่มไอเดีย "วันนี้ทำอะไรดี"

## Defaults ที่ใช้ใน v1

ค่าที่เลือกไว้ให้เป็นค่าเริ่มต้นของ v1 (เจ้าของยืนยันแล้ว: group ต่อ user สูงสุด 20 และแหล่งอัตราแลกเปลี่ยนเป็นค่าสมมติ) อยากเปลี่ยนข้อไหนให้แก้ที่นี่ แล้วโค้ดอ่านจาก `config.ts`

- 1 user มี duo group ได้ 1 อัน
- ใน duo group แฟนเห็นรายละเอียดนัดส่วนตัวของเราทั้งหมด (ไม่ใช่เฉพาะนัดที่แชร์เข้า group) ยกเว้นนัดที่ตั้ง Hidden
- เฉพาะเจ้าของ group สร้างลิงก์เชิญได้
- ลิงก์เชิญ friends group อายุเริ่มต้น 7 วัน ใช้ได้หลายคน; duo group 24 ชม. ใช้ได้ครั้งเดียว
- เตือนก่อนนัดค่าเริ่มต้น 1 ชม.
- ออกจาก group ไม่ได้ถ้ายังมียอดค้าง (ต้องเคลียร์ก่อน หรือให้เจ้าของตัดยอดทิ้ง)
- โหวตหาวันมีแค่ "ว่าง" (ไม่มี "ถ้าจำเป็น")
- สกุลหลักของ group เป็น THB ยอดสุทธิและ QR พร้อมเพย์ใช้ THB เท่านั้น รายการสกุลอื่นแปลงเป็น THB ก่อนสรุป
- เจ้าของลบ group ได้และกู้คืนได้ภายใน 30 วัน
- group ต่อ user สูงสุด 20 (ยืนยันแล้ว)
- v1 แก้นัดซ้ำได้แค่ "ทุกครั้ง" ยังไม่มี "แก้เฉพาะครั้งนี้"
- ผู้สร้างนัดเปลี่ยนเวลาหรือยกเลิก → แจ้งคนที่ตอบ Going/Maybe
- แหล่งอัตราแลกเปลี่ยน: เก็บเป็นค่าสมมติไว้ก่อน (ยังไม่เลือกบริการ) ออกแบบให้เปลี่ยนแหล่งได้ที่จุดเดียวและผู้ใช้แก้เลขเองได้เสมอ
- แพลนเป็นของส่วนตัวคนเดียว ไม่แชร์ใน group
- เมื่อ Apply แพลน ระบบเขียนทับเฉพาะ to-do ตั้งแต่วันนี้เป็นต้นไปที่ยังไม่ติ๊กและยังไม่ถูกแก้เอง

## Hosting และการย้ายที่

**แผน (เปลี่ยน 2026-12-23):** รันบน Vercel Hobby + Neon free แทนคอมที่ห้อง เพราะต้องการฟรีทั้งหมดและไม่กรอกบัตร ข้อจำกัดที่รู้อยู่:

- ไม่มีดิสก์ถาวร → รูปเก็บใน database (`STORAGE_DRIVER=database`)
- ไม่มี worker ที่รันค้าง และ cron แผนฟรีรันได้วันละครั้ง → **ต้องออกแบบการเตือนก่อนนัดใหม่ก่อนเริ่ม milestone 5** (ให้บริการข้างนอกเรียกถี่จะทำให้ Neon ไม่พัก และน่าจะเกินโควตา compute ฟรี)
- Hobby ใช้ได้เฉพาะงานส่วนตัว ไม่เชิงพาณิชย์

**กฎที่ต้องทำตามตั้งแต่ Milestone 1 เพื่อให้ย้ายง่าย:**

- ทุกอย่างรันผ่าน docker compose ไฟล์เดียว ตั้งค่าทั้งหมดผ่าน environment variable (ไม่ฝัง path หรือ host ในโค้ด)
- ใช้ Postgres มาตรฐาน ห้ามใช้ฟีเจอร์เฉพาะของผู้ให้บริการรายใดรายหนึ่ง ย้ายด้วย dump/restore
- ไฟล์รูปเขียน/อ่านผ่านชั้น storage ชั้นเดียว (interface เช่น put/get/delete) วันนี้เก็บลงดิสก์ วันหน้าสลับไป S3-compatible (เช่น Cloudflare R2) โดยไม่แก้ส่วนอื่น
- งานเบื้องหลัง (แจ้งเตือน, rollover to-do) แยกเป็น process worker ต่างหาก และเขียน job ให้เรียกผ่านฟังก์ชันเดียวกัน เพื่อให้เปลี่ยนไปใช้ cron ได้ถ้าย้ายไปบริการแบบ serverless
- สำรองข้อมูลตั้งแต่วันแรก: `pg_dump` ทุกคืน + คัดลอกโฟลเดอร์รูปไปที่อื่น (เช่น Google Drive) และทดลอง restore อย่างน้อยหนึ่งครั้ง
- บันทึกเวลาเป็น UTC และใช้ Docker image ที่รันได้ทั้ง x86 และ ARM (เผื่อย้ายไป Oracle Ampere)

**ทางย้ายที่เป็นไปได้:** (1) VM ฟรีเช่น Oracle Cloud เปลี่ยนโค้ดน้อยสุด (2) Neon + Vercel + R2 ไม่ต้องดูแลเซิร์ฟเวอร์ แต่ต้องแก้ส่วนงานเบื้องหลัง ไม่แนะนำ Supabase free เพราะโปรเจกต์ถูก pause หลังไม่มีคนใช้ประมาณหนึ่งสัปดาห์

## หน้า Welcome

หลังสมัครและดู recovery code แล้ว หน้า “How will you use Wanwan?” ให้เลือกจุดเริ่มต้น และพาไปต่อทันที: Just for me → Today, With friends or family → New group, With my person → Add my person มีปุ่ม Skip for now กลับ Today คำตอบไม่ถูกเก็บเป็นการตั้งค่า และทุกคนได้เมนู 4 แท็บเท่ากัน

## สีแอป (Color tokens)

**กฎ:** ทุกสีต้องมีชื่อ ห้ามเขียนโค้ดสี (hex, rgb, สีจาก Tailwind เดิม) ในโค้ดแอปเลย ค่า hex อยู่ไฟล์เดียว `design/tokens.json` แล้วสคริปต์สร้าง `theme.css` (Tailwind 4) กับ `tokens.ts` ให้ ใช้ผ่าน class เช่น `bg-primary` หรือ `color("primary")` ในที่ใช้ class ไม่ได้ (manifest, QR, อีเมล) มีสคริปต์ `check-no-hex` รันใน CI และ pre-commit จะ fail ถ้าเจอสีดิบ ชุดไฟล์อยู่ใน \`design/tokens/\` ของแพ็กเกจส่งต่อ ติดตั้งใน milestone 1

สีในดีไซนตอนนี้มี 69 ค่า รวมเฉดใกล้เคียงแล้วเหลือ **48 token**

| ชื่อ | Hex | ใช้ที่ |
| --- | --- | --- |
| `bg` | #FFF8F7 | พื้นหลังแอป |
| `surface` | #FFFFFF | การ์ด, sheet, ช่องกรอก, แถบเมนู |
| `surface-soft` | #FFF0EE | กล่องไอคอน, ไฮไลต์อ่อน |
| `surface-tint` | #FCE8E6 | ราง segmented control, ปุ่ม pill รอง |
| `surface-pink` | #FFE4E2 | ป้ายชมพู |
| `border` | #F5E3E1 | ขอบการ์ด |
| `border-field` | #F3DAD8 | ขอบช่องกรอก |
| `divider` | #FBE7E5 | เส้นคั่นแถว |
| `border-dashed` | #E8C9C6 | ปุ่มเพิ่มแบบเส้นประ |
| `text` | #3A2A31 | ข้อความหลัก |
| `text-muted` | #7A6670 | ข้อความรอง, label |
| `text-faint` | #B9A7AE | ลูกศร, ปิดใช้งาน |
| `primary` | #F7B2B2 | ปุ่มหลัก |
| `primary-pressed` | #EE9C9A | ปุ่มหลักตอนกด |
| `on-primary` | #7A2E2E | ข้อความ/ไอคอนบนปุ่มหลัก |
| `accent` | #B4504F | แท็บที่เลือก, ลิงก์, ไอคอน |
| `accent-strong` | #8E3B3A | ข้อความบนป้ายชมพู |
| `danger` | #B42318 | ลบ, error, เครื่องหมาย \* |
| `danger-soft` | #FDECEA | พื้น error/ไอคอนลบ |
| `success` | #215C40 | Going, จ่ายแล้ว (ข้อความ/ไอคอน) |
| `success-soft` | #D9F2E6 | พื้นป้าย success |
| `warning` | #D4A017 | รอ, วันเกิด (ไอคอน) |
| `warning-text` | #5C4600 | ข้อความบน warning-soft |
| `warning-soft` | #FFF1C2 | Maybe, พื้นวันสำคัญ |
| `cat-eat-bg` / `cat-eat-fg` | #FFE3D3 / #7A3E1D | หมวด Eat |
| `cat-travel-bg` / `cat-travel-fg` | #D9F2E6 / #215C40 | หมวด Travel |
| `cat-movie-bg` / `cat-movie-fg` | #E6E0FF / #4A3A8C | หมวด Movie |
| `cat-activity-bg` / `cat-activity-fg` | #FFE4E2 / #8E3B3A | หมวด Activity |
| `group-duo` | #E58B88 | สี Duo |
| `group-purple` / `group-blue` / `group-green` / `group-yellow` | #7C6CD0 / #4A90D9 / #4F9D7A / #D4A017 | สีกลุ่มให้เลือก |
| `cal-mine` / `cal-special` | #4A90D9 / #D4A017 | สีปฏิทินของนัดส่วนตัวและวันพิเศษ |
| `cal-mine-soft` / `cal-purple-soft` | #E4EFFA / #EFEBFB | พื้นกล่องนัดในหน้า Day |
| `avatar-1` ... `avatar-6` | #FFDAD6, #DCD3FF, #D9F2E6, #FFF1C2, #DDEEFF, #FFE3D3 | พื้นอวาตาร์เริ่มต้น |
| `overlay` | #3A2A314D | สีมืดหลัง bottom sheet |
| `google-blue` / `-red` / `-yellow` / `-green` | #4285F4 / #EA4335 / #FBBC05 / #34A853 | โลโก้ Google เท่านั้น (สีแบรนด์ ห้ามแก้) |

**สีใกล้เคียงที่ต้องรวมตอนทำจริง:** เส้นขอบอ่อนทั้งหมด (#E8D5D3, #E5DCE0, #F2DEDC) → `border-field`; เส้นประ (#E9C6C3, #F2CBC8, #F5C2BD, #F0B8B5) → `border-dashed`; พื้นชมพูอ่อน (#FFF4F2, #FFF6F5) → `surface-soft`/`bg`; สีตัวอักษรสีเขียว/ม่วง/น้ำเงิน/เหลืองอื่นๆ ให้รวมเข้า `success`, `group-purple`, `group-blue`, `warning-text` ในที่ที่ใช้เป็นสีเน้น สีจะเปลี่ยนเล็กน้อยบนหน้าจอ แต่ไม่ให้เห็นความต่างชัด
