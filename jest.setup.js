// jest.setup.js

// Import additional matchers for Jest
import '@testing-library/jest-dom/extend-expect';

// Mock global objects if needed
global.fetch = require('jest-fetch-mock');

// Set up global variables
global.__DEV__ = true;

// Configure additional test frameworks or libraries
// For example, configuring Enzyme for React testing
// import { configure } from 'enzyme';
// import Adapter from 'enzyme-adapter-react-16';
// configure({ adapter: new Adapter() });