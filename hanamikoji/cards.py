"""Card and geisha constants for Hanamikoji."""

CARD_COUNTS = (2, 2, 2, 3, 3, 4, 5)
GEISHA_VALUES = CARD_COUNTS
FULL_DECK = [g for g, n in enumerate(CARD_COUNTS) for _ in range(n)]
ACTIONS = ("secret", "trade_off", "gift", "competition")
