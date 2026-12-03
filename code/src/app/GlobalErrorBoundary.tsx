import { Component, type ReactNode } from 'react';
import './GlobalErrorBoundary.css';

type Props = { children: ReactNode };
type State = { failed: boolean };

export class GlobalErrorBoundary extends Component<Props, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  private retry = () => {
    this.setState({ failed: false });
  };

  render() {
    if (this.state.failed) {
      return (
        <main className="global-error" role="alert" aria-labelledby="global-error-title">
          <div className="global-error__content">
            <p className="global-error__eyebrow">Instituto Foton</p>
            <h1 id="global-error-title">Não foi possível exibir esta página.</h1>
            <p>
              O portal encontrou uma falha ao carregar o conteúdo. Tente novamente ou volte ao
              início.
            </p>
            <div className="global-error__actions">
              <button type="button" onClick={this.retry}>
                Tentar novamente
              </button>
              <a href={import.meta.env.BASE_URL}>Voltar ao início</a>
            </div>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
