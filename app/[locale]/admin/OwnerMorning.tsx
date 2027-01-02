"use client";

import { useEffect, useState } from "react";

type Cheer = [message: string, translation: string, face: number];
const notes: Cheer[][] = [[["Here’s to a full wallet and a very peaceful inbox.", "", 0], ["Shall we make a lot of money today?", "", 1], ["오늘도 화이팅!", "You’ve got this today!", 7], ["How many classes until we’re sitting on a beach?", "", 4], ["I asked my boss for a raise. She’s checking the spreadsheet.", "", 2], ["쉬어 가도 괜찮아.", "It’s okay to take a break.", 5], ["Sending you a little kiss and a big fat paycheck in spirit.", "", 6], ["Today, we are absolutely getting paid on time.", "", 8], ["우와, 벌써 여기까지 왔어!", "Wow, look how far you’ve come!", 3], ["Ready to turn a little chitchat into cold, hard cash?", "", 1], ["Shall we make money after a tiny nap?", "", 5], ["오늘은 뭘 배워 볼까?", "What shall we learn today?", 4], ["Let’s get paid, Teacher Jes!", "", 7], ["No working through lunch. I mean it, Jesica.", "", 8], ["지금도 충분히 잘하고 있어.", "You’re doing just fine.", 0], ["Wait, did we just make money in pajamas?", "", 3], ["My business plan? Talk a lot. Occasionally stop for rice.", "", 2], ["늘 너를 응원해!", "I’m always rooting for you!", 6], ["I like this little business of ours. Cute boss, too.", "", 0], ["Big dreams, little laptop. Let’s go!", "", 7], ["이대로 포기할 순 없지!", "We’re not giving up that easily!", 8], ["A little love for the girl behind the business.", "", 6], ["What’s today’s goal, boss? Pesos, peace, or both?", "", 4], ["오늘도 센스 있게!", "Work your magic today!", 1], ["The CEO is currently buffering. Please offer coffee.", "", 5], ["Is that a booking or did my phone just get prettier?", "", 3], ["오늘도 신나게 웃자!", "Let’s have a good laugh today!", 2], ["Let’s teach a little English and fund a little adventure.", "", 0], ["Could “more money, fewer meetings” be our mission statement?", "", 4], ["힘차게 출발하자!", "Let’s start strong!", 7], ["Let’s laugh all the way to the bank. It’s in my phone.", "", 2]], [["Hope someone makes your day with a very sweet message.", "", 6], ["어쩜 이렇게 잘해?", "How are you this good?", 3], ["Nice try, self-doubt. We have a business to run.", "", 8], ["How about we flirt with financial freedom today?", "", 1], ["오늘도 수고 많았어.", "You’ve worked hard today.", 5], ["I came for the flexible hours. Who scheduled all these classes?", "", 2], ["Let’s make the bank balance blush.", "", 1], ["조금 다르게 생각해 볼까?", "What if we look at it differently?", 4], ["Let’s get rich enough to have a designated nap room.", "", 5], ["A payment notification? You shouldn’t have. Actually, yes, you should.", "", 3], ["너만의 속도로 가자.", "Go at your own pace.", 0], ["We are not checking email in bed. That’s pillow territory.", "", 8], ["Time to turn that charm into tuition!", "", 7], ["오늘도 사랑 가득!", "Sending lots of love today!", 6], ["A nice day to be paid for being a good listener.", "", 0], ["Here’s a hug from your favorite coworker. Me.", "", 6], ["행복한 일이 가득하길!", "Here’s to a day full of joy!", 2], ["If we finish early, what’s our little reward?", "", 4], ["Let’s break a personal record today!", "", 7], ["이 정도는 가볍지!", "You’ve got this one in the bag!", 1], ["Who gave you permission to be this good at business?", "", 3], ["Today’s staff benefit: a really good stretch.", "", 5], ["오늘은 내가 이긴다!", "Today I’m winning this one!", 8], ["May your coffee be sweet and your clients even sweeter.", "", 6], ["Coffee in hand, bills in check. That’s the dream.", "", 0], ["잠깐 눈을 감아 봐.", "Close your eyes for a moment.", 5], ["My student said I’m funny. Putting that on the invoice.", "", 2], ["How do we make this easier and still get paid?", "", 4], ["넌 할 수 있어!", "You can do it!", 7]], [["Who’s cute, clever, and about to get paid?", "", 1], ["Nobody puts this much effort in for free.", "", 8], ["세상에, 또 해냈네!", "Oh my, you did it again!", 3], ["Today’s policy: no discounts on your own worth.", "", 8], ["Let’s get this bread. And maybe some butter and a mango shake.", "", 2], ["지금 가장 중요한 건 뭘까?", "What matters most right now?", 4], ["One sleepy teacher, still worth every peso.", "", 5], ["One more class for the vacation fund!", "", 7], ["네 미소가 참 좋아.", "I love your smile.", 0], ["Shall we earn that beach trip one class at a time?", "", 1], ["Is that a new student? Quick, look like we know things!", "", 3], ["너는 참 소중해.", "You mean so much.", 6], ["May your students be chatty and your bank app cheerful.", "", 0], ["Hang on. We get paid for this much fun?", "", 3], ["걱정아, 저리 가!", "Worries, shoo!", 8], ["Is today a save-for-the-future day or a buy-the-cake day?", "", 4], ["Go get those pesos, gorgeous!", "", 7], ["웃음꽃이 활짝 피었네!", "Look at that smile bloom!", 2], ["Can we earn passive income by lying very, very still?", "", 5], ["A kiss for every little worry. Off you go.", "", 6], ["살짝 웃고 시작할까?", "How about a smile to start?", 1], ["I love working for myself. The boss knows all my excuses.", "", 2], ["Look at you, making a living in your slippers.", "", 0], ["잠깐, 이걸 다 혼자 했어?", "Wait, you did all this yourself?", 3], ["Let’s spoil the woman who makes all this possible.", "", 6], ["Which island are we teaching our way to next?", "", 4], ["한 걸음 더 나아가자!", "One more step forward!", 7], ["Let’s give the accountant something juicy to report.", "", 1], ["We’re getting that savings goal. It can run, but it can’t hide.", "", 8], ["졸리면 잠깐 자자.", "Sleepy? Take a little nap.", 5], ["No more “just five minutes” after closing time.", "", 8]], [["What if we got a little richer before lunch?", "", 1], ["마음 편히 시작하자.", "Start with an easy heart.", 0], ["Here’s to full classes and an even fuller wallet!", "", 7], ["Would you look at that? A whole business with your name on it.", "", 3], ["좋은 생각은 천천히 와.", "Good ideas take their time.", 4], ["I said “small talk.” My student brought a 40-minute story.", "", 2], ["The boss says take five. She looks like she needs ten.", "", 5], ["수고한 너에게 하트 하나!", "A little heart for all your work!", 6], ["What would rich, well-rested Jesica do?", "", 4], ["Good things take time. So does a proper breakfast.", "", 0], ["오늘은 네가 주인공!", "You’re the star today!", 1], ["Another renewal? Someone likes your jokes!", "", 3], ["Wake me up when the payment comes through.", "", 5], ["수업도 즐거워야지!", "Lessons should be fun for you too!", 2], ["A tiny heart for every student you made feel brave.", "", 6], ["Let’s make future us ridiculously proud!", "", 7], ["완벽주의는 잠깐 비켜!", "Step aside, perfectionism!", 8], ["Should we call it a business expense if it improves morale?", "", 4], ["The snack budget stays. End of discussion.", "", 8], ["어깨에 힘을 빼자.", "Let your shoulders relax.", 5], ["My favorite English tense? Present payments.", "", 2], ["Today’s little luxury? A gap between classes.", "", 0], ["어라, 실력이 더 늘었네!", "Oh, you’ve gotten even better!", 3], ["Dear Jesica, I’m a big fan of what you’re building.", "", 6], ["Time to put that pretty voice on the payroll.", "", 1], ["오늘도 해내자!", "Let’s make it happen today!", 7], ["That spreadsheet picked the wrong girl today.", "", 8], ["Let’s make a living without losing sleep over it.", "", 5], ["오늘의 작은 목표는?", "What’s one small goal for today?", 4], ["The fridge is five steps from the office. Excellent location.", "", 2]], [["Shall we turn good grammar into good money?", "", 1], ["오늘은 오늘만큼만.", "Do what you can today.", 0], ["Imagine opening your bank app and gasping for a good reason.", "", 3], ["Ready, set, get those renewals!", "", 7], ["많이 아껴 줄게.", "I’ll take good care of you.", 6], ["Can a mango shake count as a team-building activity?", "", 4], ["Look at you making people feel at home in another language.", "", 6], ["실수해도 씩 웃고 다시!", "Grin and give it another go!", 1], ["Wait, did somebody say “twice a week”?", "", 3], ["Let’s make enough for the life we keep saving pictures of.", "", 0], ["기죽지 마, 당당하게!", "Don’t shrink back. Stand tall!", 8], ["Team Jesica, reporting for a very good day!", "", 7], ["A little rest for the company’s most valuable asset.", "", 5], ["배꼽 빠지게 웃는 날이 되길!", "Hope you laugh till your belly hurts!", 2], ["Let’s be expensive and worth every peso.", "", 1], ["May your kindness come back with interest.", "", 6], ["오늘도 반짝이는 아이디어가!", "Another brilliant idea!", 3], ["What’s one thing we can do today to spoil future us?", "", 4], ["Imagine telling younger you that people pay you to talk.", "", 0], ["선생님, 화이팅!", "Go, Teacher Jes!", 7], ["Repeat after me: my time is valuable.", "", 8], ["Turns out talking in class was career preparation.", "", 2], ["기지개 한번 쭉 펴자.", "Take a nice long stretch.", 5], ["My boss and I wore the same outfit again.", "", 2], ["Somebody get this hardworking woman a pillow.", "", 5], ["작은 걸음도 소중해.", "Little steps matter too.", 0], ["Look at you casually running an international operation!", "", 3], ["How about a little income with that coffee?", "", 1], ["네가 있어 참 다행이야.", "I’m so glad you’re here.", 6], ["Let’s make some noise for the woman running this show!", "", 7], ["No, we are not buying another notebook until we use one.", "", 8]], [["답을 천천히 찾아보자.", "Take your time finding the answer.", 4], ["Put your feet up. The business can stand for a minute.", "", 5], ["A little progress, a little profit, a little peace.", "", 0], ["이 정도에 질 순 없지!", "This little thing won’t beat us!", 8], ["You deserve flowers. And someone else doing the dishes.", "", 6], ["Let’s teach our way to that dream trip!", "", 7], ["네 매력을 살짝 보여 줘.", "Let a little charm shine through.", 1], ["What if today’s little inquiry becomes a three-year student?", "", 3], ["If we taught from a beach, would the waves need to be on mute?", "", 4], ["좋아하는 걸 마음껏 즐겨!", "Enjoy what you love to the fullest!", 2], ["Here’s to students who stay and coffee that stays warm.", "", 0], ["Let’s charm the socks off a trial student today.", "", 1], ["용기 내서 도전하자!", "Be brave and go for it!", 7], ["One awkward lesson cannot take down this whole operation.", "", 8], ["What if we put lunch on the calendar first?", "", 4], ["오늘은 무리하지 말자.", "Take it easy today.", 5], ["Today’s staff meeting is me talking to the kettle.", "", 2], ["Let’s be sweet to ourselves today. Dessert counts.", "", 6], ["와, 이건 진짜 대단해!", "Wow, that’s truly impressive!", 3], ["I’m in the business of minding everybody’s pronunciation.", "", 2], ["I refuse to let a tiny loading circle ruin my mood.", "", 8], ["다른 길도 있을 거야.", "There’s another way.", 4], ["Is that confidence I see? It looks expensive.", "", 3], ["Rest those lovely eyes. The spreadsheet will wait.", "", 5], ["넌 믿음직한 사람이야.", "You’re someone people can count on.", 0], ["Ready to make your calculator do a happy dance?", "", 1], ["Time to give that savings goal a proper push!", "", 7], ["오늘은 너를 더 사랑해 줘.", "Give yourself extra love today.", 6], ["Ready to make a little magic before lunch?", "", 7], ["We built a whole school out of “Can you hear me?”", "", 0]], [["내 시간은 내가 지킨다!", "I’m protecting my time!", 8], ["How much would it cost to hire someone to find my phone?", "", 4], ["Love you lots, little boss lady.", "", 6], ["일단 해 보고 생각하자!", "Give it a go and see!", 1], ["One deep breath before we start talking for a living.", "", 5], ["Oh my. A student who did the optional homework?", "", 3], ["오늘도 웃을 일이 생길 거야.", "Something will make you smile today.", 2], ["Do you think the bank misses us? Shall we make a deposit?", "", 4], ["Let’s get paid to ask people what they ate.", "", 1], ["한숨 돌리고 다시 하자.", "Catch your breath, then try again.", 5], ["I hope something lovely lands in your inbox today.", "", 0], ["I wanted to work in finance. Now I count how many classes until dinner.", "", 2], ["두 팔 벌려 기회를 맞자!", "Welcome opportunity with open arms!", 7], ["Today we fight the urge to say yes to everything.", "", 8], ["Sending good luck straight to your inbox.", "", 6], ["이런 재능까지 있었어?", "You can do that too?", 3], ["Let’s make today worth putting on the highlight reel!", "", 7], ["Shall we give the travel fund a little kiss?", "", 1], ["어떤 수업을 해 볼까?", "What kind of lesson shall we try?", 4], ["Let’s put the “break” back in between classes.", "", 5], ["Move over, nerves. Teacher Jes is taking attendance.", "", 8], ["그냥 너라서 좋아.", "I like you just as you are.", 6], ["Did we just find a free hour? In this economy?", "", 3], ["My salary expectations? Enough to stop doing math at the supermarket.", "", 2], ["다정함은 너의 힘이야.", "Kindness is your strength.", 0], ["What’s the exchange rate between teaching hours and hotel breakfasts?", "", 4], ["A little thank-you for all those extra five minutes.", "", 6], ["잘한 건 크게 자랑하자!", "Brag a little about that win!", 2], ["Even money machines need a little maintenance.", "", 5], ["Let’s earn a little more than we spend on cute things.", "", 0], ["오늘도 귀여움 한 스푼!", "Add a spoonful of cuteness today!", 1]], [["Three cheers for getting paid to be curious!", "", 7], ["Look who remembered to charge the laptop!", "", 3], ["비교는 그만, 내 길을 가자!", "Enough comparing. I’ve got my own path!", 8], ["Today’s look: cute, capable, accepting transfers.", "", 1], ["We’re not apologizing for having office hours.", "", 8], ["준비됐지? 가자!", "Ready? Let’s go!", 7], ["I hope you get a compliment so lovely you screenshot it.", "", 6], ["The Wi-Fi works and I know what page we’re on. Unstoppable.", "", 2], ["물 한 모금 마실까?", "How about a sip of water?", 5], ["A quiet day with paid invoices sounds delightful.", "", 0], ["How about we make one brave little business decision?", "", 4], ["깜짝 선물 같은 하루가 되길!", "May today feel like a surprise gift!", 3], ["Let’s teach plurals. One peso, many pesos. Many, many pesos.", "", 2], ["Dear alarm clock, you win this round.", "", 8], ["네 마음은 뭐라고 해?", "What’s your heart saying?", 4], ["Can you believe you used to be nervous about doing this?", "", 3], ["What’s better than a compliment? A compliment and a renewal.", "", 1], ["넌 너답게 할 때 제일 멋져.", "You shine when you’re yourself.", 0], ["How about a paid vacation to the sofa?", "", 5], ["Let’s land that booking and do a victory dance!", "", 7], ["따뜻한 마음을 보낼게.", "Sending a little warmth your way.", 6], ["May your favorite students bring their favorite stories.", "", 0], ["Bring on the students. We’ve got stories to tell!", "", 7], ["나를 너무 몰아붙이지 말기!", "No being too hard on myself!", 8], ["A nap would look really good on today’s schedule.", "", 5], ["A fully paid term? Be still, my heart.", "", 3], ["기분 전환엔 간식이지!", "Snack break for the win!", 1], ["What if the most profitable idea today is saying no?", "", 4], ["You’re someone’s favorite part of learning English.", "", 6], ["귀여운 실수는 추억으로!", "Funny little mistakes make great memories!", 2], ["Treat yourself like a teacher you’d love to keep.", "", 6]], [["Just a girl, her laptop, and a surprisingly international career.", "", 0], ["와, 네 노력 좀 봐!", "Wow, look at all that effort!", 3], ["I love a good plot twist. Like getting paid early.", "", 2], ["No more underestimating the girl in the yellow shirt.", "", 8], ["조금 느린 날도 괜찮아.", "Slow days are okay too.", 5], ["Let’s make some money and act surprised about it.", "", 1], ["Could we get a sponsor for the phrase “One more time”?", "", 4], ["조금만 더 힘내!", "Hang in there a little longer!", 7], ["Your favorite employee deserves a bonus. Hint: it’s you.", "", 1], ["Who’s ready to make a very cute profit?", "", 7], ["지금 이대로도 좋아.", "You’re lovely just as you are.", 0], ["My student asked for a harder question. I asked how to save money.", "", 2], ["Today we finish the task that keeps looking at us funny.", "", 8], ["너에게 행운을 보낼게!", "Sending you good luck!", 6], ["What if your next big break starts with a tiny “Hi”?", "", 3], ["Let’s make bedtime the one appointment we keep.", "", 5], ["잠깐 생각할 시간을 갖자.", "Give yourself a moment to think.", 4], ["Let’s give the savings account something to smile about.", "", 0], ["Let’s give the bank app something to celebrate!", "", 7], ["네 웃음엔 전염성이 있어!", "Your laugh is contagious!", 2], ["Did that child just use the word “nevertheless”?", "", 3], ["What shall we teach today that wasn’t in the lesson plan?", "", 4], ["넌 다 계획이 있구나!", "Look at you with a plan!", 1], ["Coffee first. World domination can wait.", "", 5], ["Something sweet for the sweetest voice in the meeting.", "", 6], ["실수 한 번에 흔들리지 말자!", "One little slip won’t shake us!", 8], ["You deserve a love letter from your savings account.", "", 6], ["That last little bill is going down.", "", 8], ["가끔은 멍하니 있어도 돼.", "You can daydream sometimes.", 5], ["You make hard things sound easy. That’s a billable skill.", "", 0]], [["I work from home. My lunch keeps calling me into meetings.", "", 2], ["벌써 하나 끝냈어?", "One done already?", 3], ["Which goal gets a few more pesos today?", "", 4], ["Shall we make the rent money in our house clothes?", "", 1], ["오늘도 멋지게 해 보자!", "Let’s make today amazing!", 7], ["Well, hello there, potential new favorite student!", "", 3], ["We’re saving energy today. Very financially responsible.", "", 5], ["질문 하나로 시작해 볼까?", "Shall we start with a question?", 4], ["I’m putting my foot down. Right into a comfy slipper.", "", 8], ["Let’s make “paid in full” our favorite expression.", "", 1], ["고마워, 늘 애써 줘서.", "Thank you for all that you do.", 6], ["I just gave myself Employee of the Month. Tough competition.", "", 2], ["Another day, another chance to be a kid’s favorite teacher!", "", 7], ["한 번에 하나씩 하자.", "One thing at a time.", 0], ["What if the next chapter involves a passport stamp?", "", 4], ["A well-earned treat tastes better. What are we having?", "", 0], ["오늘은 운도 네 편!", "Luck’s on your side today!", 1], ["What a surprise it would be to finish early. Shall we try?", "", 3], ["Let’s turn that big idea into a little extra income!", "", 7], ["할 말은 해도 돼!", "You’re allowed to speak up!", 8], ["Quiet, please. A future millionaire is recharging.", "", 5], ["Here’s a little heart for the things nobody saw you do.", "", 6], ["즐거움도 실력이야!", "Having fun is a talent too!", 2], ["How about a date with a very handsome paycheck?", "", 1], ["Should we start charging the gecko tuition?", "", 4], ["너라면 가능해!", "You can make this happen!", 7], ["We will drink the water we brought to this desk.", "", 8], ["I hired myself for my people skills. And my laptop.", "", 2], ["어머, 생각보다 쉽잖아!", "Oh, that’s easier than expected!", 3], ["Here’s to making a living and having time to live.", "", 0], ["May your next message start with “Teacher, good news!”", "", 6]], [["숨을 깊게 들이마셔 봐.", "Take a deep breath in.", 5], ["Some kids bring homework. Others bring a live chicken.", "", 2], ["Go show them why they booked you!", "", 7], ["천천히 가도 잘 가고 있어.", "Slow is still moving forward.", 0], ["Look how much you’ve built with one little webcam!", "", 3], ["Let’s turn a few “hellos” into a few more zeros.", "", 1], ["오늘은 뭘 덜어 낼까?", "What can you take off your plate?", 4], ["What a lovely day to close the laptop on time.", "", 5], ["Tell the Wi-Fi I’m not in the mood for games.", "", 8], ["네 마음 참 예쁘다.", "You have such a lovely heart.", 6], ["Let’s make every minute on that mic count!", "", 7], ["A sleepy start still counts as a start.", "", 5], ["나도 소중하거든!", "I matter too, you know!", 8], ["A tiny reminder that you’re loved outside office hours too.", "", 6], ["I like the sound of “Teacher Jes is fully booked.”", "", 0], ["맛있는 거 먹고 행복하자!", "Eat something delicious and enjoy it!", 2], ["Oh, the things people will tell you for speaking practice!", "", 3], ["What’s the going rate for an excellent dinosaur impression?", "", 4], ["조금 뻔뻔해도 괜찮아.", "A little cheekiness is allowed.", 1], ["오늘도 네 편이야.", "I’m on your side today, too.", 0], ["어깨 펴고 멋지게!", "Shoulders back. Own it!", 1], ["힘을 모아 한 번 더!", "Gather your strength for one more go!", 7], ["작은 기쁨도 크게 누려!", "Enjoy little joys in a big way!", 2], ["We’re keeping our promises to ourselves today. Nonnegotiable.", "", 8], ["피곤할 땐 쉬는 게 먼저야.", "When you’re tired, rest comes first.", 5], ["Big hugs for the brave girl who started all this.", "", 6], ["처음엔 누구나 낯설어.", "Everything feels unfamiliar at first.", 4], ["와, 용기가 대단한데!", "Wow, that took courage!", 3], ["You know what sounds luxurious? Eight whole hours.", "", 5], ["Here’s to happy students and happy payday dances!", "", 7]], [["너도 사랑받을 자격이 있어.", "You deserve to feel loved too.", 6], ["Who needs a corner office? We’ve got the snack drawer.", "", 1], ["Another country on the student list? Where’s the map?", "", 3], ["네가 쌓아 온 시간을 믿어.", "Trust the time you’ve put in.", 0], ["No letting the laundry interrupt a perfectly good break.", "", 8], ["My bank asked for my occupation. Professional yapper, obviously.", "", 2], ["그냥 궁금해해도 좋아.", "It’s okay to be curious.", 4], ["Imagine if today’s trial brings the whole family!", "", 3], ["You’re doing beautifully, even on the messy days.", "", 6], ["잘하는 거 하나 더 들켰네!", "Caught you being talented again!", 1], ["Ready to put the “earn” in “learn”?", "", 7], ["May today be kind to you and generous with the pesos.", "", 0], ["오늘은 미루지 않겠어!", "No putting it off today!", 8], ["Today’s investment: a proper lunch and a little silence.", "", 5], ["Can we put “professional confidence booster” on a business card?", "", 4], ["오늘 수업도 웃음 가득!", "Fill today’s lessons with laughter!", 2], ["How many snacks does a successful CEO need?", "", 4], ["Wouldn’t it be wild if the plan actually worked?", "", 3], ["You made yourself a job where you get to meet lovely people.", "", 0], ["Let’s be the reason the savings account feels spoiled.", "", 1], ["Here’s to a lesson so funny we both forget it’s grammar.", "", 2], ["Let’s make some money and some very good memories!", "", 7], ["I hope you get spoiled a little today.", "", 6], ["Make way. A small business owner has big plans.", "", 8], ["Let’s order the slow morning with extra sleep.", "", 5], ["The office is open. It smells like garlic rice.", "", 0], ["Good hair, good mood, good time to send an invoice.", "", 1], ["쉬는 것도 연습이야.", "Rest takes practice too.", 5], ["Who put a comedian in charge of grammar?", "", 2], ["What would make today feel like a little win?", "", 4], ["이렇게 많이 배웠다니!", "Look how much you’ve learned!", 3]]];
function position(index:number) {
  return [(index % 3)*50+"%",Math.floor(index/3)*50+"%"].join(" ");
}
const zone = "Asia/Manila";
const calendar = new Intl.DateTimeFormat("en-US", {
  timeZone: zone, month: "numeric", day: "numeric", hour: "numeric", hourCycle: "h23",
});
const label = new Intl.DateTimeFormat("en-US", {
  timeZone: zone, weekday: "long", month: "long", day: "numeric", year: "numeric",
});
function ManilaDay(ms: number) {
  const parts = calendar.formatToParts(ms);
  const n = (key: string) => Number(parts.find(p => p.type === key)!.value);
  const h = n("hour");
  return { key: new Date(ms+8*3600000).toISOString().slice(0,10), date: label.format(ms), thought: notes[n("month")-1][n("day")-1],
    period: h < 5 || h >= 18 ? "evening" : h < 12 ? "morning" : "afternoon" };
}

const extras: Cheer[] = [
  ["Girl, we have bills to pay.", "", 8], ["Another student? Yes, please!", "", 7],
  ["Have you eaten yet, boss?", "", 4], ["오늘도 돈 많이 벌자!", "Let’s make a lot of money today!", 1],
  ["Being the CEO is exhausting, huh?", "", 5], ["Remember why we started.", "", 0],
  ["Guess who deserves a raise?", "", 3], ["Your office bestie says hi!", "", 6],
  ["We’re calling that a business expense, right?", "", 2],
  ["One more class for the beach fund?", "", 1], ["칭찬 도장 꾹!", "A gold star for you!", 7],
  ["Did we just get paid to talk about lunch?", "", 3], ["Step away from the spreadsheet.", "", 8],
  ["Let’s give those shoulders a break.", "", 5], ["Tiny high five from tiny me!", "", 2],
  ["잘하고 있어!", "You’re doing great!", 6]
];
const specials:Record<string,Cheer>={
  first:["First trial booking of the year! Here we go!", "",7],
  quiet:["No lessons on your schedule. A little me time?", "",5],
  full:["Look at you, Miss Popular! No 25-minute slots left.", "",1],
  birthday:["Happy birthday! Cake first, business later.", "",7]
};
function chooseExtra(current:number, last?:Cheer) {
  const choices=extras.filter(x=>x[2]!==current && x!==last);
  return choices[Math.floor(Math.random()*choices.length)];
}
const eyes: number[][][] = [
 [[36,44],[65,44]],[[35,44]],[],[[36,44],[65,44]],[[35,44],[65,42]],[],[],[[36,44],[65,44]],[[36,44],[65,44]]
];

export default function OwnerMorning({firstName,initial}:{firstName:string;initial:number}) {
  const [day,setDay] = useState(()=>ManilaDay(initial));
  useEffect(()=>{
    const update=()=>setDay(ManilaDay(Date.now()));
    update();
    const timer=window.setInterval(update,30000);
    document.addEventListener("visibilitychange",update);
    return ()=>{window.clearInterval(timer);document.removeEventListener("visibilitychange",update);};
  },[]);
  const [message,setMessage]=useState<Cheer|null>(null);
  const [event,setEvent]=useState("");
  const birthday=day.key.endsWith("-02-01");
  const occasion=birthday?"birthday":event;
  const face=message?.[2] ?? day.thought[2];
  useEffect(()=>{
    setEvent("");
    setMessage(null);
    if(birthday)return;
    const controller=new AbortController();
    fetch("/api/admin/daily-schedule?welcome=1&date="+day.key,{cache:"no-store",signal:controller.signal})
      .then(r=>r.ok?r.json():null).then(data=>{
        if(!controller.signal.aborted && ["first","quiet","full"].includes(data?.moment)) setEvent(data.moment);
      }).catch(()=>{ /* Optional greetings never block the daily note. */ });
    return ()=>controller.abort();
  },[day.key,birthday]);
  useEffect(()=>{
    if(!occasion)return;
    setMessage(prev=>prev??specials[occasion]);
  },[occasion]);
  useEffect(()=>{
    if(!message)return;
    const timer=window.setTimeout(()=>setMessage(null),6500);
    const key=(e:KeyboardEvent)=>{if(e.key==="Escape")setMessage(null)};
    window.addEventListener("keydown",key);
    return ()=>{clearTimeout(timer);window.removeEventListener("keydown",key)};
  },[message]);
  return <main className={"jes-day jes-"+day.period}>
    <style>{`
      .jes-day{position:relative;isolation:isolate;display:grid;align-items:center;min-height:100svh;overflow:hidden;container-type:inline-size;color:#263d31;background:radial-gradient(ellipse at 77% 53%,#fff2db,transparent 47%),#fcf9f2}
      .jes-day .jes-pair{width:84%;max-width:1340px;margin:auto;display:grid;align-items:center;grid-template-columns:61% 37%;gap:2%;padding:10svh 0}
      .jes-day .jes-date{display:flex;gap:14px;align-items:center;letter-spacing:.17em;font:600 clamp(10px,.94cqw,14px)/1.6 Arial,sans-serif;letter-spacing:.17em;text-transform:uppercase;color:#687d62}
      .jes-date:before{content:"";background:#9aa98d;width:40px;height:1px}
      .jes-day h1{font:400 min(4.65cqw,75px)/1.18 Georgia,serif;letter-spacing:-.05em;margin:24px 0 0;text-wrap:balance;overflow-wrap:anywhere}
      .jes-day h1 em{color:#678364}
      .jes-day .jes-korean{font:600 clamp(23px,2.42cqw,38px)/1.45 "Apple SD Gothic Neo","Malgun Gothic",sans-serif;word-break:keep-all;letter-spacing:-.04em;margin:0;color:#405c48}
      .jes-day .jes-korean:lang(en){font:400 clamp(23px,2.32cqw,37px)/1.32 Georgia,serif;letter-spacing:-.02em;word-break:normal;text-wrap:balance;max-width:34ch;margin-inline:0}
      .jes-day .jes-english:empty{display:none}
      .jes-day .jes-english{font:italic clamp(18px,1.65cqw,26px)/1.45 Georgia,serif;color:#77654e;margin:7px 0 0;text-wrap:pretty}
      .jes-day .jes-line{width:94px;margin:clamp(22px,4svh,43px) 0 22px}
      .jes-day .jes-face{aspect-ratio:1;width:min(100%,58svh,460px);justify-self:center;background-image:url('/hamkke-jes.png');background-repeat:no-repeat;background-size:300% 300%;filter:drop-shadow(0 9px 10px #985a2820);clip-path:inset(0.5% 1% 1.6%)}
      .jes-day .jes-doodle{position:absolute;z-index:-1;pointer-events:none;opacity:.76}
      @container(max-width:760px){
        .jes-day .jes-pair{grid-template-columns:100%;width:91%;text-align:center;gap:24px;padding:84px 0 95px}
        .jes-day .jes-date{justify-content:center;letter-spacing:.1em}
        .jes-date:before{display:none}
        .jes-day h1{font-size:8.2cqw;margin-top:15px}
        .jes-day .jes-line{margin:18px auto 12px}
        .jes-day .jes-english{font-size:17px}.jes-day .jes-korean:lang(en){margin-inline:auto}
        .jes-day .jes-face{width:min(75%,35svh,300px)}
        .jes-day .jes-doodle{opacity:.45}
      }
      .jes-day.jes-morning{background:radial-gradient(ellipse at 76% 45%,#fff1b9,transparent 45%),#fffcf0}
      .jes-day.jes-evening{background:radial-gradient(ellipse at 76% 45%,#fff0de,transparent 45%),#eeeaf5}
      .jes-evening .jes-date,.jes-evening h1 em{color:#735e83}
      .jes-day:before{content:"";inset:0;position:absolute;pointer-events:none;opacity:.085;mix-blend-mode:multiply;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='152' height='152'%3E%3Cfilter id='p'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.62 .79' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Cpath filter='url(%23p)' d='M0 0h152v152H0z'/%3E%3C/svg%3E")}
      .jes-companion{position:relative;width:min(100%,55svh,460px);justify-self:center;aspect-ratio:1;isolation:isolate}
      .jes-companion:before{content:"";position:absolute;inset:12% 0 -5%;border-radius:50%;background:radial-gradient(ellipse,#ffd89477,transparent 68%);transform:scale(1.42);pointer-events:none}
      .jes-companion:after{content:"";position:absolute;bottom:0;left:18%;width:64%;height:4%;background:#80532a25;border-radius:50%;filter:blur(7px);z-index:-1}
      .jes-day .jes-tap{position:relative;display:block;padding:0;width:100%;height:100%;background:none;border:none;cursor:pointer;touch-action:manipulation;border-radius:24%}
      .jes-tap:focus-visible{outline:2px dashed #688066;outline-offset:6px}
      .jes-day .jes-tap .jes-face{display:block;position:relative;width:100%;height:100%;transform-origin:bottom center}
      .jes-talk{position:absolute;z-index:4;bottom:100%;left:50%;transform:translateX(-50%);width:min(112%,340px);pointer-events:none;text-align:center}
      .jes-bubble{position:relative;display:inline-block;color:#334837;background:#fffdf8;border:1px solid #ddcfb7;box-shadow:0 6px 22px #5e422310;border-radius:20px;padding:10px 18px;font:500 clamp(14px,1.13cqw,17px)/1.35 Georgia,serif;text-wrap:balance}
      .jes-bubble:after{content:"";position:absolute;left:48%;bottom:-7px;width:12px;height:12px;transform:rotate(45deg);background:#fffdf8;border-right:1px solid #ddcfb7;border-bottom:1px solid #ddcfb7}
      .jes-bubble small{display:block;margin-top:2px;color:#715e45}
      .jes-hat{position:absolute;top:-6%;right:16%;width:25%;transform:rotate(22deg)}
      .jes-party{position:absolute;bottom:1%;left:0;right:0;text-align:center;font-size:clamp(20px,2.6cqw,40px)}
      .jes-lid{position:absolute;width:21%;height:20%;margin:-10% 0 0 -10.5%;border-radius:50%;background:radial-gradient(ellipse,#ffd1ae 46%,#ffbc9b);opacity:0;transform:scaleY(0)}
      .jes-lid:before{content:"";position:absolute;inset:20% 10% 32%;border-bottom:clamp(2px,.34cqw,5px) solid #402421;border-radius:50%}
      @container(max-width:760px){
        .jes-day .jes-pair{gap:84px;padding:68px 0 85px}
        .jes-day .jes-companion{width:min(78%,35svh,300px)}
        .jes-talk{width:min(125%,82cqw)}
      }
      @media(prefers-reduced-motion:no-preference){
        .jes-companion{animation:jes-pop .7s ease-out}
        .jes-companion:after{animation:jes-shadow 5s ease-in-out infinite}
        .jes-tap .jes-face{animation:jes-breathe 5s ease-in-out infinite}
        .jes-lid{animation:jes-blink 7.4s linear infinite}
        .jes-tap:active{transform:scale(.97)}
        .jes-spark{animation:jes-twinkle 4.8s ease-in-out infinite}
        .jes-day .jes-wing{transform-origin:0 0;animation:jes-flap 3.6s ease-in-out infinite}
        .jes-day .jes-float{animation:jes-drift 8s ease-in-out infinite}
        .jes-line{animation:jes-glint 8s ease-in-out infinite}
        .jes-bubble{animation:jes-pop .3s ease-out}
      }
      @keyframes jes-pop{0%{transform:translateY(9px);opacity:0}65%{transform:translateY(-4px)}100%{transform:none;opacity:1}}
      @keyframes jes-shadow{50%{opacity:.58;transform:scaleX(.91)}}
      @keyframes jes-breathe{50%{transform:translateY(-4px) scaleY(1.007)}}
      @keyframes jes-blink{0%,64%,67%,100%{opacity:0;transform:scaleY(0)}65%,66%{opacity:1;transform:scaleY(1)}}
      @keyframes jes-twinkle{0%,100%{opacity:.35;scale:.78}50%{opacity:.95;scale:1.07}}
      @keyframes jes-drift{50%{translate:4px -6px}}
      @keyframes jes-flap{0%,30%,70%,100%{transform:scaleX(1)}40%,60%{transform:scaleX(.68)}50%{transform:scaleX(.96)}}
      @keyframes jes-glint{0%,40%,65%,100%{filter:none}53%{filter:brightness(1.35) drop-shadow(0 0 3px #efc77a)}}
    `}</style>
    {[[12,9,10,0],[89,17,9,-23],[20,89,9,14],[61,12,2,0],[8,77,1.6,0],[93,73,2,0],[54,85,1.7,0],[35,13,1,0],[70,81,1,0]].map(([x,y,w,r],i)=>
      <svg key={i} className={"jes-doodle "+(i<3?"jes-float":"jes-spark")} aria-hidden="true" style={{animationDelay:(-i*.73)+"s",left:x+"%",top:y+"%",width:w+"%",transform:`translate(-50%,-50%) rotate(${r}deg)`}} viewBox={i<3?"0 0 150 84":"0 0 30 34"}>
        {i<3 && day.period==="evening"?<g>
          <path d="M101 8A30 30 0 1 0 133 49A32 32 0 0 1 101 8" fill="#e9be72" stroke="#bd904b"/>
          <path d="M8 55L33 23L55 46L68 18" fill="none" stroke="#a288b1" strokeDasharray="3 4"/>
          {[[8,55],[33,23],[55,46],[68,18],[128,21]].map(([cx,cy])=><circle key={cx} cx={cx} cy={cy} r="3.5" fill="#c09e66"/>)}
        </g>:i<3 && day.period==="morning"?<g transform="translate(94 31)">
          <path d="M0 15Q-15 41 -50 49M-22 38Q-46 33 -42 20Q-28 21 -22 38M-10 29Q14 18 21 29Q11 39 -10 29" stroke="#748961" fill="#b3c39b" strokeWidth="2"/>
          {[0,60,120,180,240,300].map(a=><ellipse key={a} ry="14" rx="8" cy="-15" transform={`rotate(${a})`} stroke="#b09569" fill="#fffef4" strokeWidth="1.5"/>)}
          <circle r="9" fill="#efb448"/>
        </g>:i<3?<g strokeWidth="1.6" strokeLinecap="round" fill="none">
          <path d="M4 78Q20 58 55 55C90 52 72 21 55 36C33 60 96 70 115 33" stroke="#97a27a" strokeDasharray="3 6"/>
          <g transform="translate(120 27) rotate(24)" stroke="#b1815d" fill="#fac49d">
            <path className="jes-wing" d="M0 8C-2 -23 -33 -20 -14 0C-25 12 -4 17 0 8M0 8C1 -22 32 -29 15 -1C29 10 9 17 0 8"/>
            <path d="M-6 -15Q0 -8 0 12Q0 -12 5 -17" stroke="#808558" fill="none"/>
          </g>
        </g>:<path d="M15 0Q16 15 30 17Q17 18 15 34Q14 19 0 17Q13 15 15 0" fill="#d39f4f"/>}
      </svg>)}
    <section className="jes-pair">
      <div>
        <p className="jes-date">{day.date}</p>
        <h1>Good {day.period}, <em>{firstName}.</em></h1>
        <svg className="jes-line" aria-hidden="true" viewBox="0 0 100 18" fill="#c79548" style={{display:"block"}}>
          <path d="M9 0Q10 8 17 9Q10 10 9 18Q8 10 1 9Q8 8 9 0"/><path stroke="#d9bf95" d="M27 9H100"/>
        </svg>
        <p className="jes-korean" lang={day.thought[1] ? "ko" : "en"}>{day.thought[0]}</p>
        <p className="jes-english">{day.thought[1]}</p>
      </div>
      <div className="jes-companion">
        <div aria-live="polite" aria-atomic="true" className="jes-talk">
          {message && <div className="jes-bubble"><span lang={message[1]?"ko":"en"}>{message[0]}</span>
            {message[1] && <small>{message[1]}</small>}</div>}
        </div>
        <button type="button" className="jes-tap" aria-label="Get a little pep talk from Jes"
          title="Tap for a little pep talk" onClick={()=>setMessage(chooseExtra(face,message??undefined))}>
          <span className="jes-face" aria-hidden="true" style={{backgroundPosition:position(face)}}>
            {eyes[face].map(([x,y])=><span className="jes-lid" key={x} style={{left:x+"%",top:y+"%"}}/>)}
          </span>
          {birthday && <span className="jes-party" aria-hidden="true">🎉 🎂 🎉</span>}
          {birthday && <svg aria-hidden="true" className="jes-hat" viewBox="0 0 80 80">
            <path d="M40 9L8 66Q40 83 72 66Z" fill="#e79c82" stroke="#fff2db" strokeWidth="3"/>
            <path d="M30 29L55 36M20 47L65 55" stroke="#ffe9ab" strokeWidth="7"/>
            <circle cx="40" cy="9" r="8" fill="#efba56"/>
          </svg>}
        </button>
      </div>
    </section>
  </main>;
}
