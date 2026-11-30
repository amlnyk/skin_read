import { Component, type ReactNode } from 'react';
import { t } from '@/i18n';
import { Button, StateView } from '@/ui';

type Props = { children: ReactNode };
type State = { hasError: boolean };

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  // No componentDidCatch on purpose: nothing is logged, so no user data can leak into logs.

  private reset = () => {
    this.setState({ hasError: false });
  };

  render() {
    if (this.state.hasError) {
      return (
        <StateView
          role="alert"
          tone="apricot"
          title={t('errors.title')}
          text={t('errors.hint')}
          action={
            <Button fullWidth variant="secondary" onClick={this.reset}>
              {t('errors.retry')}
            </Button>
          }
        />
      );
    }
    return this.props.children;
  }
}
