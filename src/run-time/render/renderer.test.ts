// renderer.test.ts
import { Renderer } from './renderer';

describe('Renderer', () => {
  let hostElement: HTMLElement;
  let renderElement: HTMLElement;
  let renderer: Renderer;
  let onEventMock: jest.Mock;

  beforeEach(() => {
    // Create mock HTMLElements
    hostElement = document.createElement('div');
    renderElement = document.createElement('div');
    renderElement.innerHTML = '<div>Test Content</div>';

    // Create a mock onEvent function
    onEventMock = jest.fn();

    // Instantiate the Renderer
    renderer = new Renderer(hostElement, onEventMock, {});
  });

  it('should render content into the host element', () => {
    // Call the render method
    renderer.render(renderElement);

    // Assert that the host element's innerHTML matches the render element's innerHTML
    expect(hostElement.innerHTML).toBe(renderElement.innerHTML);
  });

  it('should initialize bindings', () => {
    // Spy on the traverseDomElements method
    const traverseDomElementsSpy = jest.spyOn(renderer as any, 'traverseDomElements');

    // Call the render method
    renderer.render(renderElement);

    // Assert that traverseDomElements was called with the correct arguments
    expect(traverseDomElementsSpy).toHaveBeenCalledWith(hostElement.children, {}, renderer['bindingsMap']);
  });

  // Add more test cases as needed
});