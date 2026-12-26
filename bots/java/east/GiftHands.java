public class GiftHands {
    private static final String[] NAMES = {"kind0", "kind1", "kind2", "kind3", "kind4", "kind5", "kind6"};
    private final int cardKinds;
    private final String cardName;
    private boolean picked;

    public GiftHands(int cardKinds) {
        this.cardKinds = cardKinds;
        this.cardName = NAMES[cardKinds];
    }

    public int getCardKinds() {
        return cardKinds;
    }

    public String getCardName() {
        return cardName;
    }

    public void setPicked(boolean value) {
        picked = value;
    }

    public boolean getPicked() {
        return picked;
    }
}
