import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.io.PrintStream;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

public class EastWorker {
    private static final String[] USED_NAMES = {"secret", "trade_off", "gift", "competition"};

    public static void main(String[] args) throws Exception {
        BufferedReader in = new BufferedReader(new InputStreamReader(System.in));
        PrintStream out = System.out;
        PrintStream sink = new PrintStream(OutputStream.nullOutputStream());
        String line;
        while ((line = in.readLine()) != null) {
            line = line.trim();
            if (line.isEmpty()) continue;
            if (line.equals("QUIT")) break;
            try {
                System.setOut(sink);
                String result = handle(line);
                System.setOut(out);
                out.println(result);
                out.flush();
            } catch (Throwable error) {
                System.setOut(out);
                String message = String.valueOf(error.getMessage()).replace('\n', ' ');
                out.println("ERROR " + message);
                out.flush();
            }
        }
    }

    private static String handle(String line) {
        String[] tok = line.split("\\s+");
        String command = tok[0];
        ArrayList<GiftHands> hand = parseHand(tok[1]);
        int[] own = parseCounts(tok[2]);
        int[] opp = parseCounts(tok[3]);
        boolean[] used = parseUsed(tok[4]);
        boolean[] oppUsed = parseUsed(tok[5]);
        String[] owners = parseOwners(tok[6]);
        int[] secret = new int[7];
        int secretCard = Integer.parseInt(tok[7]);
        if (secretCard >= 0) secret[6 - secretCard] = 1;
        int[] discards = new int[7];
        for (int card : parseCsv(tok[8])) discards[6 - card]++;

        AiBrain brain = new AiBrain();
        if (command.equals("A")) {
            ArrayList<GiftHands> chosen = brain.thinkOut(
                own, opp, owners, used, oppUsed, hand, secret, discards
            );
            StringBuilder sb = new StringBuilder("OK");
            for (GiftHands card : chosen) sb.append(" ").append(6 - card.getCardKinds());
            return sb.toString();
        }
        if (command.equals("G")) {
            int[] offered = parseCsv(tok[9]);
            int[] kinds = new int[offered.length];
            for (int i = 0; i < offered.length; i++) kinds[i] = 6 - offered[i];
            int choice = brain.reactKindGift(
                own, opp, owners, used, oppUsed, hand, secret, discards, kinds
            );
            List<Integer> unique = new ArrayList<>();
            for (int kind : kinds) {
                if (!unique.contains(kind)) unique.add(kind);
            }
            int chosenKind = unique.get(Math.min(Math.max(choice, 0), unique.size() - 1));
            for (int i = 0; i < kinds.length; i++) {
                if (kinds[i] == chosenKind) return "CHOICE " + i;
            }
            throw new IllegalStateException("gift choice not found");
        }
        if (command.equals("C")) {
            int[] offered = parseCsv(tok[9]);
            if (offered.length != 4) throw new IllegalArgumentException("competition needs 4 cards");
            ArrayList<GiftHands> first = new ArrayList<>();
            ArrayList<GiftHands> second = new ArrayList<>();
            first.add(new GiftHands(6 - offered[0]));
            first.add(new GiftHands(6 - offered[1]));
            second.add(new GiftHands(6 - offered[2]));
            second.add(new GiftHands(6 - offered[3]));
            int choice = brain.reactLoathGift(
                own, opp, owners, used, oppUsed, hand, secret, discards, first, second
            );
            if (choice != 0 && choice != 1) throw new IllegalStateException("bad competition choice " + choice);
            return "CHOICE " + choice;
        }
        throw new IllegalArgumentException("unknown command " + command);
    }

    private static int[] parseCsv(String token) {
        if (token.equals("-") || token.isEmpty()) return new int[0];
        String[] parts = token.split(",");
        int[] values = new int[parts.length];
        for (int i = 0; i < parts.length; i++) values[i] = Integer.parseInt(parts[i]);
        return values;
    }

    private static ArrayList<GiftHands> parseHand(String token) {
        ArrayList<GiftHands> hand = new ArrayList<>();
        for (int card : parseCsv(token)) hand.add(new GiftHands(6 - card));
        return hand;
    }

    private static int[] parseCounts(String token) {
        int[] values = parseCsv(token);
        if (values.length != 7) throw new IllegalArgumentException("expected 7 counts");
        int[] counts = new int[7];
        for (int i = 0; i < 7; i++) counts[6 - i] = values[i];
        return counts;
    }

    private static boolean[] parseUsed(String bits) {
        if (bits.length() != 4) throw new IllegalArgumentException("expected 4 used flags");
        boolean[] used = new boolean[4];
        for (int i = 0; i < 4; i++) used[i] = bits.charAt(i) == '1';
        return used;
    }

    private static String[] parseOwners(String token) {
        if (token.length() != 7) throw new IllegalArgumentException("expected 7 owners");
        String[] owners = new String[7];
        for (int i = 0; i < 7; i++) {
            char ch = token.charAt(i);
            if (ch == 's') owners[6 - i] = "opponent";
            else if (ch == 'p') owners[6 - i] = "player";
            else owners[6 - i] = "first";
        }
        return owners;
    }
}
