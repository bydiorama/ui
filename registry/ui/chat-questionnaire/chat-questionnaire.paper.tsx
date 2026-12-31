// ChatQuestionnaire as a Paper component: a view of chat-questionnaire.tsx (ADR
// 0034), not distributed. In code the answers are an array of text; here they are
// layers, so the chosen one is set on the answer itself.
import Badge from '../badge/badge.paper.tsx';
import Button from '../button/button.paper.tsx';
import QuestionnaireOption from './chat-questionnaire-option.paper.tsx';

const COLOR = {
  light: { primary: 'var(--ui-text-primary)', muted: 'var(--ui-text-muted)' },
  dark: { primary: 'var(--ui-dark-text-primary)', muted: 'var(--ui-dark-text-muted)' },
};

const BODY_MD = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-body-md)',
  fontWeight: 'var(--ui-text-body-md-weight)' as never,
  lineHeight: 'var(--ui-text-body-md-leading)',
  letterSpacing: 'var(--ui-text-body-md-tracking)',
};
const BODY_SM = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-body-sm)',
  fontWeight: 'var(--ui-text-body-sm-weight)' as never,
  lineHeight: 'var(--ui-text-body-sm-leading)',
  letterSpacing: 'var(--ui-text-body-sm-tracking)',
};

export default function ChatQuestionnaire({
  question = 'What is this post for?',
  mode = 'single',
  variant = 'list',
  confirmLabel = 'Confirm',
  skipLabel = '',
  answer = '',
  state = 'rest',
  scheme = 'light',
  options = [
    <QuestionnaireOption key="launch" scheme={scheme} label="Launch announcement" />,
    <QuestionnaireOption key="hiring" scheme={scheme} label="Hiring post" />,
    <QuestionnaireOption key="other" scheme={scheme} label="Something else" isHandoff />,
  ],
}: {
  question?: string;
  /** Multiple adds the confirm button under the answers. */
  mode?: 'single' | 'multiple';
  /** Tiles puts the answers four to a row. Fill them with Questionnaire tiles. */
  variant?: 'list' | 'tiles';
  /** Only with multiple. */
  confirmLabel?: string;
  /** Beside the confirm button. Empty hides it; in code, leave it out. */
  skipLabel?: string;
  /** Shows the settled question with this as its answer. In code, leave it out until there is one. */
  answer?: string;
  /** Paper only. Unanswered turns the confirm button off, as code does until an answer is chosen. */
  state?: 'rest' | 'unanswered';
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
  /** Questionnaire options, or Questionnaire tiles. */
  options?: JSX.Element[];
}) {
  const c = COLOR[scheme];

  if (answer !== '') {
    return (
      <div layer-name="Chat questionnaire" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', boxSizing: 'border-box', width: '100%', gap: 'var(--ui-space-sm)' }}>
        <p layer-name="Question" style={{ ...BODY_SM, margin: 0, color: c.muted }}>
          {question}
        </p>
        <Badge scheme={scheme} isSelected>
          {answer}
        </Badge>
      </div>
    );
  }
  return (
    <div layer-name="Chat questionnaire" style={{ display: 'flex', flexDirection: 'column', boxSizing: 'border-box', width: '100%', gap: 'var(--ui-space-md)' }}>
      <p layer-name="Question" style={{ ...BODY_MD, margin: 0, color: c.primary }}>
        {question}
      </p>
      <div
        layer-name="Answers"
        style={
          variant === 'tiles'
            ? { display: 'flex', flexWrap: 'wrap', gap: 'var(--ui-space-sm)' }
            : { display: 'flex', flexDirection: 'column', maxWidth: 400, gap: 'var(--ui-space-sm)' }
        }
      >
        {options}
      </div>
      {mode === 'multiple' && confirmLabel && (
        <div layer-name="Confirm row" style={{ display: 'flex', alignItems: 'center', gap: 'var(--ui-space-sm)' }}>
          <Button scheme={scheme} isDisabled={state === 'unanswered'}>
            {confirmLabel}
          </Button>
          {skipLabel && (
            <Button variant="ghost" scheme={scheme}>
              {skipLabel}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
