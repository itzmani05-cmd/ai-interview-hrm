"""More Basic English questions, built from word tables. Fixed seed, so every run builds the same set."""

import random

# word:answer pairs. Wrong options are answers from other rows of the same table.
SYNONYMS = """happy:glad big:large small:tiny quick:fast smart:clever rich:wealthy begin:commence end:finish help:assist buy:purchase
choose:select answer:reply ask:enquire build:construct gather:collect show:display need:require keep:retain hard:difficult easy:simple
calm:peaceful brave:courageous angry:furious strange:odd correct:accurate empty:vacant full:complete silent:quiet enough:sufficient
famous:renowned error:mistake aim:goal gift:present danger:hazard chance:opportunity trip:journey job:occupation reduce:lessen
improve:enhance allow:permit stop:halt obtain:acquire inform:notify protect:safeguard reluctant:unwilling diligent:hardworking
brief:concise abundant:plentiful obsolete:outdated mandatory:compulsory feasible:practicable candid:frank vital:essential
prudent:cautious""".split()

ANTONYMS = """hot:cold up:down early:late open:closed light:heavy old:new wet:dry high:low near:far push:pull clean:dirty strong:weak
rich:poor accept:reject arrive:depart buy:sell win:lose remember:forget start:stop same:different safe:dangerous true:false
love:hate empty:full wide:narrow deep:shallow thick:thin rough:smooth sharp:blunt polite:rude generous:selfish expand:contract
increase:decrease include:exclude permit:forbid praise:criticise import:export majority:minority victory:defeat profit:loss
success:failure ancient:modern temporary:permanent voluntary:compulsory maximum:minimum optimistic:pessimistic transparent:opaque
arrogant:humble scarce:abundant rigid:flexible""".split()

PAST_TENSE = """go:went:goed eat:ate:eated see:saw:seed take:took:taked give:gave:gived come:came:comed buy:bought:buyed
bring:brought:bringed catch:caught:catched teach:taught:teached think:thought:thinked find:found:finded keep:kept:keeped
sleep:slept:sleeped leave:left:leaved tell:told:telled sell:sold:selled send:sent:sended spend:spent:spended build:built:builded
speak:spoke:speaked break:broke:breaked choose:chose:choosed drive:drove:drived ride:rode:rided rise:rose:rised fall:fell:falled
know:knew:knowed grow:grew:growed throw:threw:throwed fly:flew:flied swim:swam:swimmed begin:began:beginned drink:drank:drinked
sing:sang:singed ring:rang:ringed hold:held:holded stand:stood:standed win:won:winned lose:lost:losed""".split()

PLURALS = """man:men:mans woman:women:womans tooth:teeth:tooths foot:feet:foots mouse:mice:mouses leaf:leaves:leafs
knife:knives:knifes life:lives:lifes city:cities:citys baby:babies:babys box:boxes:boxs bus:buses:busses-es
potato:potatoes:potatos hero:heroes:heros analysis:analyses:analysises crisis:crises:crisises criterion:criteria:criterions
person:people:persones half:halves:halfs shelf:shelves:shelfs""".split()

# correct spelling : three wrong spellings
SPELLINGS = """separate:seperate,separete,seperete necessary:neccessary,necesary,neccesary occurred:occured,ocurred,occurd
beginning:begining,beggining,beginnig embarrass:embarass,embarras,embaras environment:enviroment,environmant,envirnment
government:goverment,governmant,govenment business:buisness,busness,bussiness calendar:calender,calandar,calander
committee:commitee,comittee,committe conscious:concious,consious,consciuos disappoint:dissapoint,disapoint,dissappoint
existence:existance,existense,exsistence foreign:foriegn,forein,foregin grammar:grammer,gramar,gramer
immediately:imediately,immediatly,immedietly independent:independant,indipendent,independint knowledge:knowlege,knowledg,knoledge
maintenance:maintainance,maintenence,maintanance occasion:occassion,ocasion,occation privilege:priviledge,privelege,privilage
professional:proffesional,professionel,profesional publicly:publically,publicaly,publiclly recommend:recomend,reccommend,recommand
schedule:schedual,shedule,scedule successful:succesful,successfull,sucessful until:untill,untile,untel truly:truely,truley,truelly
address:adress,addres,adres believe:beleive,belive,beleve""".split()

# sentence | correct | three wrong
BLANKS = """She is afraid ___ dogs.|of|from|with|by
We will meet ___ Monday.|on|in|at|of
The train leaves ___ 6 o'clock.|at|on|in|of
He was born ___ 1998.|in|on|at|by
The keys are ___ my pocket.|in|at|on to|of
She is married ___ a doctor.|to|with|by|of
I am interested ___ music.|in|on|at|for
This gift is ___ you.|for|at|of|in
He insisted ___ paying the bill.|on|in|at|for
The team consists ___ five members.|of|in|with|from
Please apply ___ the post before Friday.|for|to|at|on
She congratulated me ___ my success.|on|for|at|with
I prefer tea ___ coffee.|to|than|over to|from
He has been absent ___ last week.|since|for|from|during
They have lived here ___ ten years.|for|since|from|by
Walk ___ the bridge to reach the office.|across|among|between|during
Divide the sweets ___ the four children.|among|between|into|along
The meeting was put ___ until next week.|off|out|away|down
Please fill ___ this form.|in|up to|on|at
I look forward ___ hearing from you.|to|for|at|on
He is ___ honest man.|an|a|the few|some
She plays ___ piano well.|the|an|a few|any
I need ___ information about the course.|some|a|an|many
There are ___ people waiting outside.|many|much|a little|an
How ___ money do you have?|much|many|few|several
Neither of the answers ___ correct.|is|are|were being|have
The news ___ surprising.|is|are|were|have
Everyone ___ to attend the training.|has|have|are having|were
My brother and I ___ in the same office.|work|works|is working|has worked
Each student ___ given a certificate.|was|were|are|have been
If I ___ you, I would accept the offer.|were|am|is|be
She said that she ___ tired.|was|is being|are|be
By next June, I ___ my degree.|will have completed|completed|have completing|complete had
The work ___ before the manager arrived.|had been finished|has finishing|is finish|was finishing by
He ___ for two hours when I called.|had been sleeping|has slept|is sleeping|sleeps
We look after our parents, ___ we?|don't|aren't|doesn't|isn't
You are coming tomorrow, ___ you?|aren't|don't|isn't|won't be
This is the man ___ car was stolen.|whose|who|whom|which
The book ___ I borrowed is on the desk.|that|who|whom|whose
He ran fast ___ he would not miss the bus.|so that|because of|despite|unless to""".split("\n")


def _rows(pairs, topic, template, rng):
    answers = [p.split(":")[1] for p in pairs]
    third = len(pairs) // 3
    out = []
    for i, pair in enumerate(pairs):
        word, answer = pair.split(":")[:2]
        wrong = rng.sample([a for a in answers if a not in (answer, word)], 3)
        level = ("easy", "medium", "hard")[min(i // max(third, 1), 2)]
        out.append((topic, level, template.format(word), [answer, *wrong], answer))
    return out


def build() -> list[tuple]:
    rng = random.Random(1)
    out = _rows(SYNONYMS, "Vocabulary", "Which word is closest in meaning to '{}'?", rng)
    out += _rows(ANTONYMS, "Vocabulary", "Which word is the opposite of '{}'?", rng)
    for i, row in enumerate(PAST_TENSE):
        verb, past, wrong = row.split(":")
        options = [past, wrong, f"{verb}ing", f"{verb}s"]
        out.append(("Grammar", "easy" if i < 14 else "medium", f"What is the past tense of '{verb}'?", options, past))
    for i, row in enumerate(PLURALS):
        word, plural, wrong = row.split(":")
        options = [plural, wrong, word, f"{plural}es"]
        out.append(("Grammar", "easy" if i < 10 else "medium", f"What is the plural of '{word}'?", options, plural))
    for i, row in enumerate(SPELLINGS):
        right, wrongs = row.split(":")
        level = "medium" if i < 15 else "hard"
        out.append(("Spelling", level, f"Choose the correct spelling (question {i + 1}).", [right, *wrongs.split(",")], right))
    for i, row in enumerate(BLANKS):
        sentence, right, *wrongs = row.split("|")
        level = "easy" if i < 12 else "medium" if i < 28 else "hard"
        out.append(("Grammar", level, f"Fill in the blank: {sentence}", [right, *wrongs], right))
    return out
