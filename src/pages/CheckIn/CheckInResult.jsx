import { LuArmchair, LuCheck, LuCrown, LuHistory } from "react-icons/lu";
import { CHECK_IN_CATEGORY } from "../../services/checkInService";

const CATEGORY_VIEW = {
  [CHECK_IN_CATEGORY.CEO_RESERVED]: {
    label: "CEO Reserved",
    theme: "ceo",
    Icon: LuCrown,
  },
  [CHECK_IN_CATEGORY.RESERVED]: {
    label: "Reserved",
    theme: "reserved",
    Icon: LuArmchair,
  },
  [CHECK_IN_CATEGORY.NORMAL]: {
    label: "Normal",
    theme: "normal",
    Icon: LuCheck,
  },
};

function formatCheckInTime(value) {
  return new Date(value).toLocaleString([], {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function CheckInResult({ result, onScanNext }) {
  const { alreadyCheckedIn, record } = result;
  const category =
    CATEGORY_VIEW[record.category] || CATEGORY_VIEW[CHECK_IN_CATEGORY.NORMAL];
  const theme = alreadyCheckedIn ? "already" : category.theme;
  const Icon = alreadyCheckedIn ? LuHistory : category.Icon;

  return (
    <section className={`checkInCard checkInResult checkInResult--${theme}`}>
      <div className="checkInResultHero" role="status">
        <span className="checkInResultIcon" aria-hidden="true">
          <Icon size={44} />
        </span>
        <h2 className="checkInResultTitle">
          {alreadyCheckedIn ? "Already checked in" : "Check-in successful"}
        </h2>
        <span className="checkInResultBadge">{category.label}</span>
      </div>

      <div className="checkInBody">
        <dl className="checkInDetails">
          <div>
            <dt>{alreadyCheckedIn ? "First checked in" : "Checked in"}</dt>
            <dd>{formatCheckInTime(record.checkedInAt)}</dd>
          </div>
          <div>
            <dt>QR code</dt>
            <dd className="checkInCode">{record.code}</dd>
          </div>
        </dl>
        <button
          type="button"
          className="checkInButton checkInButtonPrimary"
          onClick={onScanNext}
        >
          Scan next
        </button>
      </div>
    </section>
  );
}
