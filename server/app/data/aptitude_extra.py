"""More aptitude questions, with each answer computed. Fixed seed, so every run builds the same set."""

import random


def build(count: int) -> list[tuple]:
    rng = random.Random(2)
    r = rng.randrange

    def numeric(topic, level, text, answer, step=1, unit=""):
        offsets = rng.sample([-3, -2, -1, 1, 2, 3], 3)
        if answer - 3 * step <= 0:
            offsets = [1, 2, 3]
        fmt = lambda n: unit.format(n) if unit else str(n)
        return (topic, level, text, [fmt(answer)] + [fmt(answer + o * step) for o in offsets], fmt(answer))

    def percent():
        p, n = rng.choice([5, 10, 15, 20, 25, 30, 40, 50, 60, 75]), r(2, 30) * 20
        return numeric("Percentages", "easy", f"What is {p}% of {n}?", p * n // 100, 2)

    def add():
        a, b = r(125, 900), r(125, 900)
        return numeric("Arithmetic", "easy", f"What is {a} + {b}?", a + b, 10)

    def multiply():
        a, b = r(6, 26), r(6, 16)
        return numeric("Arithmetic", "easy", f"What is {a} x {b}?", a * b, a)

    def cost():
        n, m, price = r(3, 9), r(10, 16), r(6, 40)
        return numeric("Arithmetic", "easy", f"{n} files cost Rs {n * price}. What do {m} files cost?", m * price, price, "Rs {}")

    def series():
        start, gap = r(2, 40), r(3, 14)
        terms = ", ".join(str(start + gap * i) for i in range(5))
        return numeric("Number series", "easy", f"What comes next: {terms}, ?", start + gap * 5, 2)

    def average():
        mean, d, e = r(20, 80), r(2, 9), r(10, 16)
        values = [mean - e, mean - d, mean, mean + d, mean + e]
        rng.shuffle(values)
        return numeric("Averages", "medium", f"What is the average of {', '.join(map(str, values))}?", mean, 2)

    def discount():
        p, price = rng.choice([10, 20, 25, 30, 40]), r(4, 60) * 100
        return numeric("Percentages", "medium", f"An item marked Rs {price} has a {p}% discount. What is the sale price?", price * (100 - p) // 100, 20, "Rs {}")

    def speed():
        v, t = r(8, 19) * 5, r(2, 7)
        return numeric("Speed", "medium", f"A vehicle covers {v * t} km in {t} hours. What is its speed in km/h?", v, 5)

    def ratio():
        a, b = rng.choice([(2, 3), (3, 4), (1, 4), (3, 5), (4, 5), (2, 5)])
        k = r(4, 25)
        return numeric("Ratios", "medium", f"Divide {(a + b) * k} in the ratio {a}:{b}. What is the larger part?", b * k, a)

    def interest():
        principal, rate, years = r(2, 30) * 500, r(4, 13), r(2, 6)
        return numeric("Interest", "hard", f"What is the simple interest on Rs {principal} at {rate}% a year for {years} years?", principal * rate * years // 100, 50, "Rs {}")

    def work():
        people, days, factor = r(3, 10), r(4, 13), r(2, 4)
        return numeric("Work", "hard", f"{people} people finish a job in {days * factor} days. How many days will {people * factor} people take?", days, 1)

    def profit():
        cost_price, p = r(2, 40) * 100, rng.choice([5, 10, 15, 20, 25])
        word, factor = rng.choice([("profit", 100 + p), ("loss", 100 - p)])
        return numeric("Profit and loss", "hard", f"Selling an item for Rs {cost_price * factor // 100} gives a {p}% {word}. What was the cost price?", cost_price, 50, "Rs {}")

    def squares():
        start = r(2, 12)
        terms = ", ".join(str((start + i) ** 2) for i in range(4))
        return numeric("Number series", "hard", f"What comes next: {terms}, ?", (start + 4) ** 2, 3)

    makers = [percent, add, multiply, cost, series, average, discount, speed, ratio, interest, work, profit, squares]
    out, seen, i = [], set(), 0
    while len(out) < count:
        question = makers[i % len(makers)]()
        i += 1
        if question[2] not in seen:
            seen.add(question[2])
            out.append(question)
    return out
